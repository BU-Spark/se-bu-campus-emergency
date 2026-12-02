import { router, useLocalSearchParams } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCallConfirmation } from '@/components/emergency/call-confirmation';
import { ContactCard } from '@/components/emergency/contact-card';
import { emergencyPresentation } from '@/components/emergency/icon';
import { DataState, EmergencyScreen, ui } from '@/components/emergency/screen';
import { useCurrentLocation } from '@/hooks/use-current-location';
import { useEmergencyTypes, useGuidanceSteps } from '@/hooks/use-emergency-data';
import { campuses, type Campus } from '@/lib/campus';
import type { ContactInfo, GuidanceStep } from '@/services/emergency-data';

/** In-app screens a step can link to (guidance_steps.link), with the button label shown in the step. */
const stepLinks = { '/aeds': 'Find an AED' } as const;
const isStepLink = (link: string | null): link is keyof typeof stepLinks => !!link && link in stepLinks;

/** A run of consecutive steps with the same section (null: an emergency without sections). */
type Section = { title: string | null; steps: GuidanceStep[] };

function groupBySection(steps: GuidanceStep[]): Section[] {
  const sections: Section[] = [];
  for (const step of steps) {
    const last = sections.at(-1);
    if (last && last.title === step.section) last.steps.push(step);
    else sections.push({ title: step.section, steps: [step] });
  }
  return sections;
}

function StepRow({
  step,
  number,
  color,
  campus,
  onCall,
  divider,
}: {
  step: GuidanceStep;
  /** Shown number; restarts at each section. */
  number: number;
  color: string;
  campus?: Campus;
  onCall: (contact: ContactInfo) => void;
  /** Draws a line above every step but a section's first. */
  divider: boolean;
}) {
  // Campus-specific numbers (BUPD, Facilities) are stored for both campuses; show the user's campus only,
  // or both with a label when the campus is not known.
  const contacts = step.contacts.filter((contact) => contact.campus === 'ALL' || !campus || contact.campus === campus);
  const link = step.link;
  return (
    <View style={[styles.step, divider && styles.divider]}>
      <View style={[styles.number, { backgroundColor: color }]}>
        <Text style={styles.numberText}>{number}</Text>
      </View>
      <View style={styles.stepCopy}>
        <Text style={styles.stepTitle}>{step.title}</Text>
        <Text style={ui.body}>{step.body}</Text>
        {isStepLink(link) && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(link)}
            style={({ pressed }) => [styles.linkButton, { backgroundColor: color }, pressed && ui.pressed]}
          >
            <Text style={ui.helpText}>{stepLinks[link]}</Text>
          </Pressable>
        )}
        {contacts.length > 0 && (
          <View style={styles.contacts}>
            {contacts.map((contact) => (
              <ContactCard
                key={contact.id}
                contact={contact}
                onCall={onCall}
                campusLabel={!campus && contact.campus !== 'ALL' ? campuses[contact.campus as Campus]?.name : undefined}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
export default function GuidanceScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const id = (Array.isArray(params.id) ? params.id[0] : params.id) ?? '';
  const query = useGuidanceSteps(id);
  const types = useEmergencyTypes();
  const location = useCurrentLocation();
  const { requestCall, confirmation } = useCallConfirmation();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionTops = useRef<Record<number, number>>({});
  const campus = location.status === 'ready' ? location.campus : undefined;
  const presentation = emergencyPresentation(id);
  const name = types.data?.find((type) => type.id === id)?.name ?? presentation.label ?? 'Emergency guidance';
  const steps = [...(query.data ?? [])].sort((a, b) => a.step_order - b.step_order);
  // step_order is the order across the whole emergency; each section is one card and its steps are
  // numbered from 1, so "Active Shooter" reads Run 1, Hide 2, Fight 3 rather than 5, 6, 7.
  const sections = groupBySection(steps);
  const jumpTo = (index: number) =>
    scrollRef.current?.scrollTo({ y: Math.max(0, (sectionTops.current[index] ?? 0) - 12), animated: true });
  return (
    <EmergencyScreen title={name} accent={presentation.color} emergency={id} scrollRef={scrollRef}>
      <Text style={styles.source}>Emergency instructions · BU EHS</Text>
      <DataState {...query} empty={!steps.length} emptyMessage="No guidance is available for this category." />
      {!query.loading && !query.error && sections.length > 1 && (
        <View style={styles.contents}>
          <Text style={styles.contentsLabel}>In this guide</Text>
          {sections.map((section, index) => (
            <Pressable
              key={`${section.title}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Jump to ${section.title ?? 'steps'}`}
              onPress={() => jumpTo(index)}
              style={({ pressed }) => [styles.contentsRow, pressed && ui.pressed]}
            >
              <View style={[styles.contentsDot, { backgroundColor: presentation.color }]} />
              <Text style={styles.contentsTitle}>{section.title ?? 'Steps'}</Text>
              <Text style={styles.contentsCount}>
                {section.steps.length} step{section.steps.length === 1 ? '' : 's'}
              </Text>
              <Text accessible={false} style={styles.contentsChevron}>
                ›
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {!query.loading &&
        !query.error &&
        sections.map((section, index) => (
          <View
            key={`${id}-${index}`}
            onLayout={(event) => {
              sectionTops.current[index] = event.nativeEvent.layout.y;
            }}
            style={styles.group}
          >
            {section.title && (
              <View style={[styles.groupHeader, { backgroundColor: presentation.tint }]}>
                <Text accessibilityRole="header" style={styles.groupTitle}>
                  {section.title}
                </Text>
                <Text style={styles.groupCount}>
                  {section.steps.length} step{section.steps.length === 1 ? '' : 's'}
                </Text>
              </View>
            )}
            {section.steps.map((step, stepIndex) => (
              <StepRow
                key={`${id}-${step.id}`}
                step={step}
                number={stepIndex + 1}
                color={presentation.color}
                campus={campus}
                onCall={requestCall}
                divider={stepIndex > 0}
              />
            ))}
          </View>
        ))}
      {confirmation}
    </EmergencyScreen>
  );
}
const styles = StyleSheet.create({
  source: { color: '#6b7280', fontSize: 13, marginBottom: 14 },
  contents: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 6,
    marginBottom: 18,
    boxShadow: '0px 1px 2px rgba(17, 24, 39, 0.06), 0px 4px 14px rgba(17, 24, 39, 0.05)',
  },
  contentsLabel: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  contentsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16 },
  contentsDot: { width: 8, height: 8, borderRadius: 4 },
  contentsTitle: { flex: 1, color: '#111827', fontSize: 16, fontWeight: '600' },
  contentsCount: { color: '#6b7280', fontSize: 14, fontWeight: '600' },
  contentsChevron: { color: '#9ca3af', fontSize: 22 },
  group: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 18,
    overflow: 'hidden',
    boxShadow: '0px 1px 2px rgba(17, 24, 39, 0.06), 0px 4px 14px rgba(17, 24, 39, 0.05)',
  },
  groupHeader: { paddingHorizontal: 16, paddingVertical: 12, gap: 2 },
  groupTitle: { color: '#111827', fontSize: 17, fontWeight: '800' },
  groupCount: { color: '#4b5563', fontSize: 13, fontWeight: '600' },
  step: { flexDirection: 'row', gap: 12, padding: 16 },
  divider: { borderTopWidth: 1, borderTopColor: '#f1f2f4' },
  number: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  stepCopy: { flex: 1, gap: 6, paddingTop: 4 },
  stepTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  linkButton: {
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginTop: 6,
  },
  contacts: { marginTop: 6, marginBottom: -12 },
});
