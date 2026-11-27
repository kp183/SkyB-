import Icon from "@/components/Icon";

interface SafetyBadgeProps {
  score?: "Good" | "Medium" | "Low" | null;
  summary?: string | null;
  tags?: string[] | null;
  compact?: boolean;
}

export default function SafetyBadge({
  score = "Good",
  summary,
  tags = [],
  compact = false,
}: SafetyBadgeProps) {
  const getBadgeStyle = () => {
    const resolvedScore = score || "Good";
    switch (resolvedScore) {
      case "Low":
        return {
          cardBg: "bg-surface-container-high border-secondary-container text-on-surface",
          badgeBg: "bg-secondary text-on-secondary shadow-[0_2px_0_#730425]",
          icon: "warning",
          label: `Safety summary: ${resolvedScore}`,
        };
      case "Medium":
        return {
          cardBg: "bg-tertiary-fixed text-on-tertiary-fixed border-tertiary shadow-[0_4px_0_#f9bd22]",
          badgeBg: "bg-tertiary-container text-on-tertiary shadow-[0_2px_0_#795900]",
          icon: "info",
          label: `Safety summary: ${resolvedScore}`,
        };
      default:
        return {
          cardBg: "bg-surface-container-lowest border-primary-container text-on-surface shadow-[0_6px_0_#c4e7ff]",
          badgeBg: "bg-primary-container text-on-primary-container shadow-[0_2px_0_#00668a]",
          icon: "shield",
          label: `Safety summary: ${resolvedScore}`,
        };
    }
  };

  const style = getBadgeStyle();
  const validTags = (tags || []).filter((t) => typeof t === "string" && t.trim().length > 0);

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label-sm text-label-sm font-bold ${style.badgeBg}`}
      >
        <Icon name={style.icon} size={14} />
        {style.label}
      </span>
    );
  }

  return (
    <div className={`rounded-xl border p-4 ${style.cardBg}`}>
      <div className="flex flex-wrap items-center gap-2 mb-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label-sm text-label-sm font-bold ${style.badgeBg}`}
        >
          <Icon name={style.icon} size={14} />
          {score || "Standard"} Safety
        </span>
        <span className="text-sm sm:text-base font-bold">{style.label}</span>
      </div>
      {summary && (
        <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
          {summary}
        </p>
      )}
      {validTags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {validTags.map((tag, idx) => (
            <span
              key={idx}
              className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm font-bold text-on-surface shadow-[0_1px_0_#bdc8d1]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
