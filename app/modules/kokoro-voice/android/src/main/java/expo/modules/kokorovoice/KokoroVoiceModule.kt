package expo.modules.kokorovoice

import android.content.Context
import android.content.res.AssetManager
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.SystemClock
import com.k2fsa.sherpa.onnx.OfflineTts
import com.k2fsa.sherpa.onnx.OfflineTtsConfig
import com.k2fsa.sherpa.onnx.OfflineTtsKokoroModelConfig
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger

/**
 * The Kokoro neural voice, run on the tablet with sherpa-onnx. No network is used.
 *
 * The JavaScript side (src/audio/kokoro.ts) decides whether this tablet is fast
 * enough; this module only loads the model, measures speed and speaks.
 */
class KokoroVoiceModule : Module() {
  private val worker = Executors.newSingleThreadExecutor()

  @Volatile private var tts: OfflineTts? = null

  // Each speak call gets a new number; stop() bumps it so older calls end early.
  private val generation = AtomicInteger(0)

  @Volatile private var track: AudioTrack? = null

  private val context: Context
    get() = appContext.reactContext ?: throw CodedException("ERR_NO_CONTEXT", "No Android context", null)

  override fun definition() = ModuleDefinition {
    Name("KokoroVoice")

    // True when the model files were bundled for this build and this ABI.
    Function("isBundled") { isBundled() }

    AsyncFunction("load") { promise: Promise ->
      worker.execute {
        try {
          ensureLoaded()
          promise.resolve(true)
        } catch (e: Throwable) {
          promise.reject("ERR_KOKORO_LOAD", e.message ?: "load failed", e)
        }
      }
    }

    // Seconds of work per second of speech for a short line. Below 1 means faster than real time.
    AsyncFunction("benchmark") { text: String, sid: Int, promise: Promise ->
      worker.execute {
        try {
          val engine = ensureLoaded()
          val start = SystemClock.elapsedRealtime()
          val audio = engine.generate(text, sid, 1.0f)
          val seconds = (SystemClock.elapsedRealtime() - start) / 1000.0
          val spoken = audio.samples.size.toDouble() / audio.sampleRate
          promise.resolve(if (spoken > 0) seconds / spoken else Double.MAX_VALUE)
        } catch (e: Throwable) {
          promise.reject("ERR_KOKORO_BENCHMARK", e.message ?: "benchmark failed", e)
        }
      }
    }

    // Speaks the text and resolves when the last sound has played (or after stop()).
    AsyncFunction("speak") { text: String, sid: Int, speed: Double, promise: Promise ->
      val mine = generation.incrementAndGet()
      stopTrack()
      worker.execute {
        try {
          speakNow(text, sid, speed.toFloat(), mine)
          promise.resolve(null)
        } catch (e: Throwable) {
          promise.reject("ERR_KOKORO_SPEAK", e.message ?: "speak failed", e)
        }
      }
    }

    Function("stop") {
      generation.incrementAndGet()
      stopTrack()
    }

    OnDestroy {
      generation.incrementAndGet()
      stopTrack()
      worker.execute {
        tts?.release()
        tts = null
      }
      worker.shutdown()
    }
  }

  private fun isBundled(): Boolean =
    try {
      context.assets.open("$ASSETS/model.int8.onnx").close()
      // Libraries are only bundled for ARM tablets; the load fails elsewhere.
      System.loadLibrary("sherpa-onnx-jni")
      true
    } catch (e: Throwable) {
      false
    }

  private fun ensureLoaded(): OfflineTts {
    tts?.let { return it }
    val assets = context.assets
    val dataDir = copyEspeakData(assets)
    val config = OfflineTtsConfig(
      model = OfflineTtsModelConfig(
        kokoro = OfflineTtsKokoroModelConfig(
          model = "$ASSETS/model.int8.onnx",
          voices = "$ASSETS/voices.bin",
          tokens = "$ASSETS/tokens.txt",
          dataDir = dataDir.absolutePath,
          lexicon = "$ASSETS/lexicon-us-en.txt",
        ),
        numThreads = Runtime.getRuntime().availableProcessors().coerceIn(1, 4),
        debug = false,
        provider = "cpu",
      ),
      maxNumSentences = 1,
    )
    return OfflineTts(assetManager = assets, config = config).also { tts = it }
  }

  /** espeak-ng reads plain files, so its data is copied out of the APK once per app version. */
  private fun copyEspeakData(assets: AssetManager): File {
    val target = File(context.filesDir, "kokoro/espeak-ng-data")
    val stamp = File(context.filesDir, "kokoro/espeak-ng-data.version")
    val version = context.packageManager.getPackageInfo(context.packageName, 0).lastUpdateTime.toString()
    if (stamp.exists() && stamp.readText() == version && target.isDirectory) {
      return target
    }
    target.deleteRecursively()
    copyAssetDir(assets, "$ASSETS/espeak-ng-data", target)
    stamp.writeText(version)
    return target
  }

  private fun copyAssetDir(assets: AssetManager, path: String, target: File) {
    val children = assets.list(path) ?: emptyArray()
    if (children.isEmpty()) {
      target.parentFile?.mkdirs()
      assets.open(path).use { input -> target.outputStream().use { input.copyTo(it) } }
      return
    }
    target.mkdirs()
    for (child in children) {
      copyAssetDir(assets, "$path/$child", File(target, child))
    }
  }

  private fun speakNow(text: String, sid: Int, speed: Float, mine: Int) {
    val engine = ensureLoaded()
    if (generation.get() != mine) return
    val rate = engine.sampleRate()
    val out = AudioTrack.Builder()
      .setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
          .build()
      )
      .setAudioFormat(
        AudioFormat.Builder()
          .setEncoding(AudioFormat.ENCODING_PCM_FLOAT)
          .setSampleRate(rate)
          .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
          .build()
      )
      .setBufferSizeInBytes(
        AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_FLOAT) * 2
      )
      .setTransferMode(AudioTrack.MODE_STREAM)
      .build()
    track = out
    try {
      out.play()
      // Each sentence is played as soon as it is ready, while the next one is generated.
      val written = SampleWriter(out) { generation.get() == mine }
      engine.generateWithCallback(text, sid, speed, written)
      // Wait for the buffered tail to finish playing.
      while (generation.get() == mine && out.playbackHeadPosition < written.frames) {
        Thread.sleep(20)
      }
    } finally {
      if (track === out) {
        track = null
      }
      try {
        out.stop()
      } catch (e: IllegalStateException) {
        // Already stopped by stop().
      }
      out.release()
    }
  }

  private fun stopTrack() {
    try {
      track?.pause()
      track?.flush()
    } catch (e: IllegalStateException) {
      // The track ended on its own.
    }
  }

  companion object {
    private const val ASSETS = "kokoro"
  }
}

/**
 * Receives each finished sentence from sherpa-onnx and plays it. sherpa-onnx calls
 * invoke(float[]) from native code by name, so this is a named class that R8 keeps
 * (see proguard-rules.pro) rather than a lambda it may rename.
 */
class SampleWriter(
  private val track: AudioTrack,
  private val stillWanted: () -> Boolean,
) : (FloatArray) -> Int {
  @Volatile var frames = 0L
    private set

  override fun invoke(samples: FloatArray): Int {
    if (!stillWanted()) {
      return 0
    }
    track.write(samples, 0, samples.size, AudioTrack.WRITE_BLOCKING)
    frames += samples.size
    return 1
  }
}
