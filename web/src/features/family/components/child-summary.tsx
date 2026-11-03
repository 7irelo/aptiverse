import {
  BookOpen,
  ChartLine,
  ClipboardCheck,
  EyeOff,
  Flag,
  type LucideIcon,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";

import { Progress } from "@/components/ui/progress";
import { humanize } from "@/features/academics/lib/stage";
import {
  criteriaLabel,
  GOAL_STATUS_LABELS,
  goalValueText,
} from "@/features/progress/lib/goals";
import {
  bandLabel,
  bandTone,
  masteryPercent,
} from "@/features/progress/lib/mastery";
import type { ChildSummary } from "@/lib/api/generated/model";
import { formatDate, formatDueLabel } from "@/lib/format/date";
import { cn } from "@/lib/utils";

/**
 * The blocks a child shares with this parent. A block the child keeps
 * private arrives with shared: false and no data (the API never fetches
 * it), and shows as a calm private state, never as empty or zero.
 */
export function ChildSummaryBlocks({
  summary,
  name,
}: {
  summary: ChildSummary;
  name: string;
}) {
  const { academics, mastery, practice, goals, tutor } = summary;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Block icon={BookOpen} title="Subjects and assessments">
        {academics.shared ? (
          <>
            <ItemList
              label="Subjects"
              empty={`${name} has not added any subjects yet.`}
              items={(academics.units ?? []).map((u) => ({
                key: u.studyUnitId,
                main: u.name,
                side: humanize(u.level),
              }))}
            />
            <ItemList
              label="Due in the next 2 weeks"
              empty="Nothing due in the next 2 weeks."
              items={(academics.upcoming ?? []).map((a) => ({
                key: a.assessmentId,
                main: a.title,
                sub: a.unitName,
                side: formatDueLabel(a.dueAt),
              }))}
            />
          </>
        ) : (
          <Private name={name} />
        )}
      </Block>

      <Block icon={ChartLine} title="Topics to work on">
        {mastery.shared ? (
          <ItemList
            label="Weakest topics"
            empty={`No practice answers yet, so there is nothing to show.`}
            items={(mastery.weakestTopics ?? []).map((t) => {
              const percent = masteryPercent(t.score);
              return {
                key: `${t.studyUnitId}:${t.topic}`,
                main: t.topic,
                side: (
                  <span className={bandTone(t.band)}>
                    {bandLabel(t.band)}
                    {percent === null ? "" : ` (${percent}%)`}
                  </span>
                ),
              };
            })}
          />
        ) : (
          <Private name={name} />
        )}
      </Block>

      <Block icon={ClipboardCheck} title="Practice tests">
        {practice.shared ? (
          <>
            <dl className="grid grid-cols-2 gap-3">
              <Stat
                label="Finished in 30 days"
                value={String(practice.completedLast30Days ?? 0)}
              />
              <Stat
                label="Average score"
                value={
                  practice.averageScorePercent === null
                    ? "No marks yet"
                    : `${Math.round(practice.averageScorePercent)}%`
                }
              />
            </dl>
            <ItemList
              label="Recent"
              empty="No practice tests marked yet."
              items={(practice.recent ?? []).map((p, i) => ({
                key: `${p.studyUnitId}:${p.gradedHour}:${i}`,
                main: p.unitName ?? "Removed subject",
                sub: formatDate(p.gradedHour),
                side: `${Math.round(p.scorePercent)}%`,
              }))}
            />
          </>
        ) : (
          <Private name={name} />
        )}
      </Block>

      <Block icon={Flag} title="Goals">
        {goals.shared ? (
          (goals.active ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {name} has no active goals right now.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {(goals.active ?? []).map((g, i) => {
                const percent =
                  g.currentValue === null || g.targetValue <= 0
                    ? null
                    : Math.min(100, (g.currentValue / g.targetValue) * 100);
                return (
                  <li
                    key={`${g.title}:${g.dueAt}:${i}`}
                    className="flex flex-col gap-1"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-medium">{g.title}</span>
                      <span className="shrink-0 text-sm text-muted-foreground">
                        {GOAL_STATUS_LABELS[g.status] ?? humanize(g.status)}
                      </span>
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {criteriaLabel(g.criteriaType)}
                      {g.unitName ? `, ${g.unitName}` : ""}.{" "}
                      {g.currentValue === null
                        ? "No progress yet"
                        : `${goalValueText(g.criteriaType, g.currentValue)} of ${goalValueText(g.criteriaType, g.targetValue)}`}
                      . {formatDueLabel(g.dueAt)}
                    </span>
                    {percent === null ? null : (
                      <Progress
                        value={percent}
                        aria-label={`${g.title}: ${Math.round(percent)}% of the way`}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )
        ) : (
          <Private name={name} />
        )}
      </Block>

      <Block icon={Sparkles} title="AI tutor use">
        {tutor.shared ? (
          <>
            <dl className="grid grid-cols-2 gap-3">
              <Stat
                label="Conversations in 30 days"
                value={String(tutor.conversationsLast30Days ?? 0)}
              />
              <Stat
                label="Questions in 30 days"
                value={String(tutor.questionsLast30Days ?? 0)}
              />
            </dl>
            <p className="text-sm text-muted-foreground">
              Counts only. What {name} asks the tutor is never shared.
            </p>
          </>
        ) : (
          <Private name={name} />
        )}
      </Block>
    </div>
  );
}

function Block({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The student keeps this block to themselves. */
export function Private({ name }: { name: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-muted p-3">
      <EyeOff
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-muted-foreground"
      />
      <p className="text-sm">
        <span className="font-medium">{name} keeps this private.</span>{" "}
        <span className="text-muted-foreground">
          Only {name} can choose to share it with you.
        </span>
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-muted p-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold">{value}</dd>
    </div>
  );
}

function ItemList({
  label,
  empty,
  items,
}: {
  label: string;
  empty: string;
  items: { key: string; main: string; sub?: string; side?: ReactNode }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">{label}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {items.map((item) => (
            <li
              key={item.key}
              className={cn(
                "flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0",
              )}
            >
              <span className="flex min-w-0 flex-col">
                <span className="break-words">{item.main}</span>
                {item.sub ? (
                  <span className="text-sm text-muted-foreground">
                    {item.sub}
                  </span>
                ) : null}
              </span>
              {item.side ? (
                <span className="shrink-0 text-right text-sm">{item.side}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
