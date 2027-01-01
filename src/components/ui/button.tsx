import Link from "next/link";
import type { ReactNode, MouseEventHandler } from "react";

type Variant = "primary" | "rose" | "secondary" | "tertiary" | "destructive";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-200 " +
  "disabled:cursor-not-allowed disabled:opacity-50 select-none";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-primary rounded-control",
  rose: "bg-rose text-white hover:bg-rose-hover rounded-control",
  secondary: "border border-ink bg-white text-ink hover:bg-petal rounded-control",
  tertiary: "text-primary underline underline-offset-4 hover:text-primary-hover",
  destructive: "bg-danger text-white hover:bg-danger-hover rounded-control",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-base",
  lg: "h-14 px-8 text-lg",
};

type SharedProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

type LinkButtonProps = SharedProps & { href: string };

type NativeButtonProps = SharedProps & {
  href?: undefined;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  "aria-label"?: string;
};

export type ButtonProps = LinkButtonProps | NativeButtonProps;

function classesFor({ variant = "primary", size = "md", className = "" }: SharedProps) {
  return [base, variants[variant], variant === "tertiary" ? "" : sizes[size], className]
    .filter(Boolean)
    .join(" ");
}

export function Button(props: ButtonProps) {
  const classes = classesFor(props);

  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={classes}>
        {props.children}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? "button"}
      disabled={props.disabled}
      onClick={props.onClick}
      aria-label={props["aria-label"]}
      className={classes}
    >
      {props.children}
    </button>
  );
}
