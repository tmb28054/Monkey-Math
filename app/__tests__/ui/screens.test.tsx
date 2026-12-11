import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { LEVEL_COUNT } from '../../src/engine/levels';
import { EFFECTIVE_DATE, PRIVACY_SECTIONS, PRIVACY_TITLE } from '../../src/privacy';
import { LevelState, Profile } from '../../src/store/store';
import { LevelMapScreen } from '../../src/ui/LevelMapScreen';
import { ProfilesScreen } from '../../src/ui/ProfilesScreen';
import { SettingsModal } from '../../src/ui/SettingsModal';
import { colors } from '../../src/ui/theme';
import { flatStyle } from './tree';
import * as speech from '../../src/audio/speech';

const BOBO: Profile = { id: 'p1', nickname: 'Bobo', avatar: 'monkey-2', createdAt: 1, introMode: 'always', introSeenDay: null };
const ZURI: Profile = { id: 'p2', nickname: 'Zuri', avatar: 'monkey-3', createdAt: 2, introMode: 'daily', introSeenDay: null };

function states(done: number, partial = 0): LevelState[] {
  return Array.from({ length: LEVEL_COUNT }, (_, i) => ({
    level: i + 1,
    correctCount: i < done ? 11 : i === done ? partial : 0,
    answers: 0,
    completed: i < done,
  }));
}

describe('LevelMapScreen', () => {
  async function map(levels: LevelState[]) {
    const onPlay = jest.fn();
    const onSwitch = jest.fn();
    await render(<LevelMapScreen profile={BOBO} states={levels} onPlay={onPlay} onSwitch={onSwitch} />);
    return { onPlay, onSwitch };
  }
  const tile = (label: RegExp) => screen.getByRole('button', { name: label });

  it('greets the child and shows done, current and locked levels', async () => {
    const { onPlay, onSwitch } = await map(states(2, 4));
    expect(screen.getByText('Hi Bobo!')).toBeTruthy();
    expect(tile(/^Level 1, Addition 0-9, done$/)).toBeTruthy();
    expect(screen.getByText('4/11')).toBeTruthy();
    const current = tile(/^Level 3,/);
    expect(flatStyle(current.props.style).backgroundColor).toBe(colors.banana);
    const locked = tile(/^Level 4, .*, locked$/);
    expect(locked.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getAllByText('🔒')).toHaveLength(LEVEL_COUNT - 3);
    await fireEvent.press(current);
    expect(onPlay).toHaveBeenCalledWith(3);
    await fireEvent.press(screen.getByRole('button', { name: 'Switch monkey' }));
    expect(onSwitch).toHaveBeenCalled();
  });

  it('opens every level for a profile named adult, in any capitals', async () => {
    const onPlay = jest.fn();
    await render(
      <LevelMapScreen profile={{ ...BOBO, nickname: 'ADULT' }} states={states(0, 0)} onPlay={onPlay} onSwitch={jest.fn()} />,
    );
    expect(screen.queryByText('🔒')).toBeNull();
    await fireEvent.press(tile(new RegExp(`^Level ${LEVEL_COUNT},`)));
    expect(onPlay).toHaveBeenCalledWith(LEVEL_COUNT);
  });
  it('keeps levels locked for a name that only contains adult', async () => {
    await render(
      <LevelMapScreen profile={{ ...BOBO, nickname: 'Adult 2' }} states={states(0, 0)} onPlay={jest.fn()} onSwitch={jest.fn()} />,
    );
    expect(screen.getAllByText('🔒')).toHaveLength(LEVEL_COUNT - 1);
  });
  it('shows no count before the first right answer', async () => {
    await map(states(0, 0));
    expect(screen.queryByText(/\/11$/)).toBeNull();
  });

  it('highlights the last level when every level is done', async () => {
    await map(states(LEVEL_COUNT));
    expect(screen.queryByText('🔒')).toBeNull();
    const last = tile(new RegExp(`^Level ${LEVEL_COUNT},`));
    expect(flatStyle(last.props.style).backgroundColor).toBe(colors.banana);
  });
});

describe('ProfilesScreen', () => {
  async function profilesScreen(profiles: Profile[], createResult: string | null = null) {
    const handlers = {
      onPick: jest.fn(),
      onCreate: jest.fn(async () => createResult),
      onDelete: jest.fn(),
      onOpenSettings: jest.fn(),
    };
    await render(<ProfilesScreen profiles={profiles} {...handlers} />);
    return handlers;
  }

  it('asks for a first monkey when there are none, with no Cancel', async () => {
    const h = await profilesScreen([]);
    expect(screen.getByText('Who is learning?')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    const go = screen.getByRole('button', { name: "Let's go!" });
    expect(go.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.changeText(screen.getByLabelText('Nickname'), 'Kiki');
    await fireEvent.press(screen.getByRole('button', { name: 'Monkey 4' }));
    expect(flatStyle(screen.getByRole('button', { name: 'Monkey 4' }).props.style).borderColor).toBe(colors.green);
    await fireEvent.press(screen.getByRole('button', { name: "Let's go!" }));
    expect(h.onCreate).toHaveBeenCalledWith('Kiki', 'monkey-4');
  });

  it('shows the reason when a name is refused', async () => {
    await profilesScreen([], 'That name is already used on this tablet');
    await fireEvent.changeText(screen.getByLabelText('Nickname'), 'Bobo');
    await fireEvent.press(screen.getByRole('button', { name: "Let's go!" }));
    expect(screen.getByText('That name is already used on this tablet')).toBeTruthy();
  });

  it('lists monkeys, greets the one picked, and adds or cancels a new one', async () => {
    const say = jest.spyOn(speech, 'speak');
    const h = await profilesScreen([BOBO, ZURI]);
    expect(screen.getByText('Tap your monkey to play')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Play as Zuri' }));
    expect(h.onPick).toHaveBeenCalledWith(ZURI);
    expect(say).toHaveBeenCalledWith('Hi Zuri!');
    await fireEvent.press(screen.getByRole('button', { name: 'Add a monkey' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Tap your monkey to play')).toBeTruthy();
  });

  it('goes back to the list after adding a monkey', async () => {
    await profilesScreen([BOBO]);
    await fireEvent.press(screen.getByRole('button', { name: 'Add a monkey' }));
    await fireEvent.changeText(screen.getByLabelText('Nickname'), 'Pip');
    await fireEvent.press(screen.getByRole('button', { name: "Let's go!" }));
    expect(screen.getByText('Tap your monkey to play')).toBeTruthy();
  });

  it('asks before removing a monkey and only removes on Remove', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const h = await profilesScreen([BOBO]);
    await fireEvent(screen.getByRole('button', { name: 'Play as Bobo' }), 'longPress');
    const [title, message, buttons] = alert.mock.calls[0] as [string, string, Array<{ text: string; onPress?: () => void }>];
    expect(title).toBe('Remove Bobo?');
    expect(message).toContain('deletes the monkey and all its progress');
    expect(buttons.map((b) => b.text)).toEqual(['Keep', 'Remove']);
    buttons[1]?.onPress?.();
    expect(h.onDelete).toHaveBeenCalledWith(BOBO);
  });

  it('opens settings with a long press on the gear', async () => {
    const h = await profilesScreen([BOBO]);
    await fireEvent(screen.getByLabelText('Settings. Press and hold.'), 'longPress');
    expect(h.onOpenSettings).toHaveBeenCalled();
  });
});

describe('SettingsModal', () => {
  async function settings(profiles: Profile[] = []) {
    const handlers = { onSfx: jest.fn(), onSpeech: jest.fn(), onClose: jest.fn(), onIntroMode: jest.fn() };
    await render(<SettingsModal visible sfxOn speechOn={false} profiles={profiles} {...handlers} />);
    return handlers;
  }

  it('has no story choices before any monkey is made', async () => {
    await settings();
    expect(screen.queryByText("Oban's story")).toBeNull();
  });

  it("lets a grown-up choose when each child sees Oban's story", async () => {
    const h = await settings([BOBO, ZURI]);
    expect(screen.getByText("Oban's story")).toBeTruthy();
    expect(screen.getByText('Plays after a child taps their monkey.')).toBeTruthy();
    const choice = (name: string) => screen.getByRole('button', { name });
    expect(choice('Bobo: Every time').props.accessibilityState).toMatchObject({ selected: true });
    expect(choice('Bobo: Once a day').props.accessibilityState).toMatchObject({ selected: false });
    expect(choice('Zuri: Once a day').props.accessibilityState).toMatchObject({ selected: true });
    expect(choice('Zuri: Never').props.accessibilityState).toMatchObject({ selected: false });
    await fireEvent.press(choice('Zuri: Never'));
    await fireEvent.press(choice('Bobo: Once a day'));
    expect(h.onIntroMode.mock.calls).toEqual([
      ['p2', 'never'],
      ['p1', 'daily'],
    ]);
  });

  it('toggles sound and speech and says nothing is sent', async () => {
    const h = await settings();
    expect(screen.getByText('Progress is saved only on this tablet. Nothing is sent anywhere.')).toBeTruthy();
    expect(screen.getByLabelText('Sound effects').props.value).toBe(true);
    await fireEvent(screen.getByLabelText('Sound effects'), 'valueChange', false);
    await fireEvent(screen.getByLabelText('Read aloud'), 'valueChange', true);
    expect(h.onSfx).toHaveBeenCalledWith(false);
    expect(h.onSpeech).toHaveBeenCalledWith(true);
    expect(screen.queryByText(/no voice installed/)).toBeNull();
  });

  it('warns when the tablet has no voice', async () => {
    jest.mocked(Speech.speak).mockImplementationOnce((_t, options) => options?.onError?.(new Error('none')));
    await speech.speak('test');
    await settings();
    expect(screen.getByText(/no voice installed/)).toBeTruthy();
  });

  it('shows the full privacy policy and goes back', async () => {
    await settings();
    await fireEvent.press(screen.getByRole('button', { name: 'Privacy' }));
    expect(screen.getByText(PRIVACY_TITLE)).toBeTruthy();
    expect(screen.getByText(`Effective date: ${EFFECTIVE_DATE}`)).toBeTruthy();
    for (const section of PRIVACY_SECTIONS) {
      expect(screen.getByText(section.heading)).toBeTruthy();
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Settings')).toBeTruthy();
  });

  it('closes from the policy page and opens on settings next time', async () => {
    const h = await settings();
    await fireEvent.press(screen.getByRole('button', { name: 'Privacy' }));
    // The Android back button asks the modal to close.
    await fireEvent(screen.root as NonNullable<typeof screen.root>, 'requestClose');
    expect(h.onClose).toHaveBeenCalled();
    expect(screen.getByText('Settings')).toBeTruthy();
  });

  it('closes with the Close button', async () => {
    const h = await settings();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(h.onClose).toHaveBeenCalled();
  });
});
