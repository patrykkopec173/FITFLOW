import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '../components/AppIcon';
import { AppText } from '../components/AppText';
import { WeekStrip } from '../components/WeekStrip';
import { WorkoutPanel } from '../components/WorkoutPanel';
import { BottomNavigation } from '../components/BottomNavigation';
import { PrototypeNotice } from '../components/PrototypeNotice';
import { PrimaryButton } from '../components/PrimaryButton';
import { FloatingAssistantButton } from '../components/FloatingAssistantButton';
import { ActiveWorkoutBanner } from '../components/ActiveWorkoutBanner';
import { colors, layout, radius, spacing } from '../design/tokens';
import { referenceWeek } from '../data/home';
import { useTraining } from '../state/TrainingContext';
import { useProfile } from '../state/ProfileContext';

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const [selectedDate, setSelectedDate] = useState(24);
  const [notice, setNotice] = useState<string | null>(null);
  const training = useTraining();
  const { profile } = useProfile();
  const liveWeek = referenceWeek.map((item) => ({ ...item, session: training.getSessionForDate({ year: 2026, month: 10, day: item.date }) }));
  const day = liveWeek.find((candidate) => candidate.date === selectedDate) ?? liveWeek[1];
  const completedSessions = liveWeek.filter((item) => item.session?.status === 'completed').length;
  const plannedSessions = liveWeek.filter((item) => Boolean(item.session)).length;
  const upcoming = liveWeek.find((item) => item.date > selectedDate && item.session?.status === 'scheduled');
  const noPlan = preview === 'no-plan'; // QA fixture: /?preview=no-plan
  const compact = width <= 370;
  const pagePadding = compact ? spacing.x4 : spacing.x5;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.main}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingHorizontal: pagePadding }]}
          showsVerticalScrollIndicator
        >
          <View style={styles.header}>
            <AppText variant="brand">fitflow</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open your profile"
              onPress={() => router.push('/profile')}
              style={styles.avatar}
            >
              <AppText variant="bodyStrong">{profile.name.trim().charAt(0).toUpperCase() || 'G'}</AppText>
            </Pressable>
          </View>

          {training.storageWarning && <View style={styles.storageWarning}><AppText variant="bodyStrong">Saving is unavailable</AppText><AppText variant="body">{training.storageWarning}</AppText></View>}

          <AppText variant="eyebrow" color={colors.muted} style={styles.dateLabel}>
            TUESDAY, 24 NOVEMBER
          </AppText>
          <AppText variant="display" style={compact ? styles.compactTitle : undefined}>
            {selectedDate === 24 ? 'Today' : day.fullDay}
          </AppText>
          <ActiveWorkoutBanner />

          {!noPlan ? (
            <>
              <WeekStrip days={liveWeek} selectedDate={selectedDate} onSelect={setSelectedDate} />
              <WorkoutPanel
                key={selectedDate}
                session={day.session}
                isToday={selectedDate === 24}
                onPrimaryAction={(label) => {
                  if ((label === 'Start workout' || label === 'View planned workout') && day.session) {
                    if (training.draft?.phase === 'active' && training.draft.sessionId !== day.session.id) setNotice('Resume or finish your active workout first');
                    else router.push({ pathname: '/workout', params: { sessionId: day.session.id } });
                  } else if (label === 'Next session') {
                    setSelectedDate(26);
                  } else if (label === 'Create Your First Plan') router.push('/plan');
                  else setNotice(label);
                }}
              />
              <View style={styles.weekSummary}>
                <View style={styles.summaryHeading}>
                  <AppText variant="section">Your week</AppText>
                </View>
                <View style={styles.weekStat}>
                  <AppText variant="stat">{completedSessions} / {plannedSessions}</AppText>
                  <View style={styles.statDivider} />
                  <AppText variant="body" color={colors.muted} style={styles.statLabel}>sessions completed</AppText>
                </View>
                <View style={styles.progressSegments} accessibilityLabel={`${completedSessions} of ${plannedSessions} sessions completed`}>
                  {Array.from({ length: plannedSessions }, (_, index) => (
                    <View key={index} style={[styles.segment, index < completedSessions && styles.segmentDone]} />
                  ))}
                </View>
                <Pressable accessibilityRole="button" onPress={() => router.navigate('/training')} style={styles.calendarLink}>
                  <AppText variant="bodyStrong" color={colors.atlantic} style={styles.calendarText}>Open calendar</AppText>
                  <Ionicons name="chevron-forward" size={17} color={colors.atlantic} />
                </Pressable>
              </View>
              {upcoming && <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Upcoming session ${upcoming.fullDay} ${upcoming.date} November, ${upcoming.session?.title}`}
                onPress={() => { setSelectedDate(upcoming.date); }}
                style={styles.upNext}
              >
                <Ionicons name="calendar-outline" size={24} color={colors.muted} style={styles.upNextIcon} />
                <View style={styles.upNextCopy}>
                  <AppText variant="eyebrow" color={colors.muted}>UP NEXT</AppText>
                  <AppText variant="bodyStrong">{upcoming.day}, {upcoming.date} Nov · {upcoming.session?.title}</AppText>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.atlantic} />
              </Pressable>}
            </>
          ) : (
            <View style={styles.noPlan}>
              <AppText variant="eyebrow" color={colors.muted}>YOUR TRAINING</AppText>
              <AppText variant="section" style={styles.noPlanTitle}>No workout plan yet</AppText>
              <AppText variant="body" color={colors.muted} style={styles.noPlanDescription}>
                Build a routine manually, or invite AI to suggest options as you go. You stay in control.
              </AppText>
              <PrimaryButton label="Create Your First Plan" onPress={() => router.push('/plan')} />
            </View>
          )}
          <View style={styles.scrollTail} />
        </ScrollView>

        <FloatingAssistantButton />
        <BottomNavigation activeTab="Home" onPendingTab={setNotice} />
        <PrototypeNotice destination={notice} onDismiss={() => setNotice(null)} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  main: { flex: 1 },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.x6, marginBottom: spacing.x7 },
  avatar: { width: 40, height: 40, backgroundColor: colors.quiet, borderRadius: radius.circle, alignItems: 'center', justifyContent: 'center' },
  dateLabel: { marginBottom: spacing.x2 },
  compactTitle: { fontSize: 38, lineHeight: 43 },
  weekSummary: { marginTop: spacing.x8 + spacing.x2 },
  summaryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.x2 },
  calendarLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2, minHeight: layout.minimumTouchTarget, marginTop: spacing.x3 },
  calendarText: { fontSize: 14 },
  weekStat: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.x4, marginBottom: spacing.x5, gap: spacing.x4 },
  statDivider: { height: 29, width: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  statLabel: { flexShrink: 1 },
  progressSegments: { flexDirection: 'row', gap: 7 },
  segment: { height: 10, backgroundColor: colors.quiet, borderRadius: radius.circle, flex: 1 },
  segmentDone: { backgroundColor: colors.atlanticStrong },
  upNext: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, marginTop: spacing.x5, paddingTop: spacing.x5, minHeight: 86, paddingRight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.x3 },
  upNextIcon: { marginLeft: 2 },
  upNextCopy: { flex: 1, gap: 2 },
  scrollTail: { height: 116 },
  noPlan: { marginTop: spacing.x5, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: spacing.x7, gap: spacing.x3 },
  noPlanTitle: { marginTop: spacing.x1 },
  noPlanDescription: { marginBottom: spacing.x4 },
  storageWarning: { borderLeftWidth: 3, borderColor: '#A14B3F', padding: spacing.x4, gap: spacing.x2, backgroundColor: colors.quiet, marginBottom: spacing.x4 },
});
