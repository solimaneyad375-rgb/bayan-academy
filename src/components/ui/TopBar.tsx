import React from "react";
import { getSessionUser, isAdminRole } from "@/lib/auth";
import { TopBarClient } from "./TopBarControls";

export async function TopBar({
  title,
  subtitle,
  logoHref = "/",
  landing = false,
  publicNav = false,
}: {
  title: string;
  subtitle?: string;
  logoHref?: string;
  landing?: boolean;
  publicNav?: boolean;
}) {
  const user = await getSessionUser().catch(() => null);

  return (
    <TopBarClient
      title={title}
      subtitle={subtitle}
      logoHref={logoHref}
      landing={landing}
      publicNav={publicNav || landing}
      user={
        user
          ? {
              fullName: user.fullName,
              isAdmin: isAdminRole(user.role),
            }
          : null
      }
    />
  );
}
