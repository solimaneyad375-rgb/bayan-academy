import React from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "secondary" | "gold" | "quiet" | "danger";

const variantClass: Record<ButtonVariant, string> = {
  primary: "bayan-btn-primary",
  secondary: "bayan-btn-secondary",
  gold: "bayan-btn-gold",
  quiet: "bayan-btn-quiet",
  danger: "bayan-btn-danger",
};

type BaseProps = {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
};

type ButtonProps = BaseProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: undefined;
  };

type LinkButtonProps = BaseProps & {
  href: string;
  target?: string;
  rel?: string;
  onClick?: () => void;
};

export function Button({
  variant = "primary",
  fullWidth = false,
  className = "",
  children,
  ...props
}: ButtonProps | LinkButtonProps) {
  const classes = `bayan-btn ${variantClass[variant]} ${fullWidth ? "w-full" : ""} ${className}`;

  if ("href" in props && props.href !== undefined) {
    const { href, target, rel, onClick } = props;
    return (
      <Link href={href} target={target} rel={rel} onClick={onClick} className={classes}>
        {children}
      </Link>
    );
  }

  const buttonProps = props as Omit<ButtonProps, keyof BaseProps>;
  return (
    <button type={buttonProps.type ?? "button"} className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
