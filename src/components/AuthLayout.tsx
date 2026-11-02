"use client";

import { ReactNode } from "react";
import Image from "next/image";
// import { Shield } from "lucide-react";

interface AuthLayoutProps {
  title: string;
  description?: string;
  bottomTextPrefix?: string;
  bottomLinkHref?: string;
  bottomLinkText?: string;
  children: ReactNode;
}

const AUTH_SIDE_IMAGES = [
  { src: "/images/dash-image-1.png", alt: "Admin managing transactions on a laptop" },
  { src: "/images/dash-image-2.png", alt: "Manage users illustration" },
  { src: "/images/dash-image-3.png", alt: "View matches illustration" },
  { src: "/images/dash-image-4.png", alt: "Admin managing users on a laptop" },
];

export default function AuthLayout({
  title,
  description,
  bottomTextPrefix,
  bottomLinkHref,
  bottomLinkText,
  children,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 lg:py-12">
      <div className="grid w-full max-w-[1500px] grid-cols-1 gap-1 lg:grid-cols-12">
        <div className="hidden lg:flex items-center justify-center col-span-7">
          <div className="grid w-[92%] min-h-[80vh] grid-cols-2 content-center gap-4 rounded-3xl border border-muted-foreground/10 bg-muted/30 p-6">
            {AUTH_SIDE_IMAGES.map((image) => (
              <div
                key={image.src}
                className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-background"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 1500px) 35vw, 500px"
                  className="object-cover"
                  priority={image.src.endsWith("dash-image-1.png")}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center lg:justify-start lg:col-span-5">
          <div className="w-full min-h-[65vh] max-w-lg rounded-2xl border-6 border-muted-foreground/5 bg-background shadow-sm p-6 md:p-8">
            <div className="mt-6 text-center">
              <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
              {description ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>

            <div className="mt-6 space-y-6">{children}</div>

            {bottomTextPrefix && bottomLinkHref && bottomLinkText ? (
              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground">
                  {bottomTextPrefix}{" "}
                  <a
                    href={bottomLinkHref}
                    className="text-primary hover:underline font-medium"
                  >
                    {bottomLinkText}
                  </a>
                </p>
              </div>
            ) : null}

            <div className="mt-8 text-center text-xs text-muted-foreground">
              <a href="/terms" className="hover:underline mr-3">
                Terms of Use
              </a>
              <a href="/privacy" className="hover:underline">
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
