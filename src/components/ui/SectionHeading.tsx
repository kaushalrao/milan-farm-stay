interface SectionHeadingProps {
  title: string;
  as?: "h2" | "h3";
  size?: "md" | "lg";
  className?: string;
}

export default function SectionHeading({
  title,
  as = "h2",
  size = "lg",
  className = "mb-3 md:mb-5",
}: SectionHeadingProps) {
  const Tag = as;
  const textSize =
    size === "md"
      ? "text-lg md:text-2xl"
      : "text-lg md:text-2xl lg:text-3xl";

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <div className="flex-1 h-px bg-border" />
      <Tag
        className={`font-serif ${textSize} font-semibold text-text-secondary tracking-wide text-center uppercase`}
      >
        {title}
      </Tag>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

