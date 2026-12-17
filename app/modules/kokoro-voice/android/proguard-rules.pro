# sherpa-onnx's native code finds its Kotlin classes and fields by name, so R8 must not rename them.
-keep class com.k2fsa.sherpa.onnx.** { *; }
# SampleWriter.invoke(float[]) is called from sherpa-onnx's native code.
-keep class expo.modules.kokorovoice.SampleWriter { *; }
