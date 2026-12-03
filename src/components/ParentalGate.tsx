import React, { useCallback, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors } from '../theme/colors';
import { GateChallenge, isGateAnswerCorrect, makeGateChallenge } from '../utils/parentalGate';

// Parent check for purchases, restores, external links and settings (App Store
// guideline 1.3). Works on iOS and Android, unlike Alert.prompt, and uses an on-screen
// keypad so the system keyboard never covers it in landscape.
//
// Usage in a screen:
//   const parentGate = useParentalGate();
//   parentGate.ask('Please solve to open settings:', () => navigation.navigate('Settings'));
//   ...render {parentGate.element} once inside the screen.

type GateRequest = { message: string; onSuccess: () => void };

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'] as const;

export const useParentalGate = () => {
  const [request, setRequest] = useState<GateRequest | null>(null);
  const [requestCount, setRequestCount] = useState(0);
  // Approved action waiting for the modal to finish closing. On iOS, presenting a
  // screen while a modal is still dismissing can be silently dropped.
  const pendingSuccess = useRef<(() => void) | null>(null);

  const ask = useCallback((message: string, onSuccess: () => void) => {
    setRequestCount(count => count + 1);
    setRequest({ message, onSuccess });
  }, []);

  const runPending = () => {
    const action = pendingSuccess.current;
    pendingSuccess.current = null;
    action?.();
  };

  const approve = () => {
    if (!request) return;
    pendingSuccess.current = request.onSuccess;
    setRequest(null);
    // iOS runs it from onDismiss; the timer is a fallback. runPending runs at most once.
    setTimeout(runPending, Platform.OS === 'ios' ? 700 : 0);
  };

  const element = (
    <ParentalGateModal
      key={requestCount}
      request={request}
      onCancel={() => setRequest(null)}
      onApprove={approve}
      onDismiss={runPending}
    />
  );

  return { ask, element };
};

const ParentalGateModal: React.FC<{
  request: GateRequest | null;
  onCancel: () => void;
  onApprove: () => void;
  onDismiss: () => void;
}> = ({ request, onCancel, onApprove, onDismiss }) => {
  const { width, height } = useWindowDimensions();
  const [challenge, setChallenge] = useState<GateChallenge>(() => makeGateChallenge());
  const [entry, setEntry] = useState('');
  const [wrong, setWrong] = useState(false);

  const compact = height < 430;
  const keySize = Math.max(40, Math.min(compact ? 44 : 60, (height - (compact ? 150 : 230)) / 4));
  const cardWidth = Math.min(width - 32, compact ? 560 : 420);

  const submit = () => {
    if (!request) return;
    if (isGateAnswerCorrect(challenge, entry)) {
      onApprove();
      return;
    }
    setWrong(true);
    setEntry('');
    setChallenge(makeGateChallenge());
  };

  const press = (key: (typeof KEYS)[number]) => {
    if (key === 'ok') return submit();
    setWrong(false);
    if (key === 'del') return setEntry(value => value.slice(0, -1));
    setEntry(value => (value.length >= 3 ? value : value + key));
  };

  const prompt = (
    <View style={compact ? styles.promptCompact : undefined}>
      <Text style={styles.title}>Parents Only</Text>
      <Text style={styles.message}>{request?.message}</Text>
      <Text style={styles.question} accessibilityLabel={`What is ${challenge.question}?`}>
        {challenge.question} = <Text style={styles.entry}>{entry || '?'}</Text>
      </Text>
      <Text style={[styles.feedback, !wrong && styles.hidden]}>That's not correct. Try this one.</Text>
      <Pressable onPress={onCancel} style={styles.cancel} accessibilityRole="button">
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </View>
  );

  const keypad = (
    <View style={[styles.keypad, { width: keySize * 3 + 16 }]}>
      {KEYS.map(key => (
        <Pressable
          key={key}
          onPress={() => press(key)}
          accessibilityRole="button"
          accessibilityLabel={key === 'del' ? 'Delete' : key === 'ok' ? 'Submit' : key}
          style={({ pressed }) => [
            styles.key,
            { width: keySize, height: keySize * 0.8 },
            key === 'ok' && styles.okKey,
            pressed && styles.keyPressed,
          ]}
        >
          <Text style={[styles.keyText, key === 'ok' && styles.okText]}>
            {key === 'del' ? '⌫' : key === 'ok' ? 'OK' : key}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <Modal
      visible={!!request}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      onDismiss={onDismiss}
      supportedOrientations={['landscape', 'landscape-left', 'landscape-right', 'portrait']}
    >
      <View style={styles.backdrop}>
        <View style={[styles.card, { width: cardWidth }, compact && styles.cardCompact]}>
          {prompt}
          {keypad}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  cardCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 16,
  },
  promptCompact: { flex: 1 },
  title: { fontSize: 22, fontWeight: '900', color: colors.text, textAlign: 'center' },
  message: { fontSize: 15, color: colors.textLight, textAlign: 'center', marginTop: 4 },
  question: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 8 },
  entry: { color: colors.primary },
  feedback: { fontSize: 14, color: colors.danger, textAlign: 'center', marginTop: 4 },
  hidden: { opacity: 0 },
  cancel: { alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16, marginTop: 4 },
  cancelText: { fontSize: 16, color: colors.textLight, fontWeight: '700' },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  key: {
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E1E6EB',
  },
  keyPressed: { opacity: 0.6 },
  keyText: { fontSize: 22, fontWeight: '800', color: colors.text },
  okKey: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  okText: { color: '#FFFFFF' },
});
