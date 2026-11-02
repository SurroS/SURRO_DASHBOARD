"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, User as UserIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { adminService } from "@/lib/api";
import type { User } from "@/lib/api/types";
import { useAuth } from "@/lib/auth";
import { hasRouteAccess } from "@/lib/routes";
import { SEARCHABLE_PAGES, matchesPage } from "@/lib/searchPages";
import {
  getRoleLabel,
  getUserName,
  getUserSearchText,
  getUserUsername,
} from "@/lib/userDisplay";

interface Suggestion {
  key: string;
  label: string;
  detail: string;
  href: string;
  kind: "user" | "page" | "all";
}

const DEBOUNCE_MS = 250;
const MAX_USERS = 5;
const MAX_PAGES = 4;

export default function GlobalSearch() {
  const router = useRouter();
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  const canSearchUsers = hasRouteAccess(user?.role, "/user-management");

  useEffect(() => {
    const handle = window.setTimeout(() => setTerm(query.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    if (!term || !canSearchUsers) {
      setUsers([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    adminService
      .getUsers({ page: 1, limit: MAX_USERS, search: term })
      .then((response) => {
        if (cancelled) return;
        const needle = term.toLowerCase();
        setUsers(
          response.data
            .filter(
              (item) =>
                item.role !== "ADMIN" && getUserSearchText(item).includes(needle)
            )
            .slice(0, MAX_USERS)
        );
      })
      .catch(() => {
        if (!cancelled) setUsers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [term, canSearchUsers]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const suggestions = useMemo<Suggestion[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const needle = trimmed.toLowerCase();

    const userItems: Suggestion[] = users.map((item) => {
      const username = getUserUsername(item);
      return {
        key: `user-${item.id}`,
        label: getUserName(item),
        detail: [getRoleLabel(item.role), username && `@${username}`, item.email]
          .filter(Boolean)
          .join(" · "),
        href: `/user-management/${item.id}`,
        kind: "user",
      };
    });

    const pageItems: Suggestion[] = SEARCHABLE_PAGES.filter(
      (page) => matchesPage(page, needle) && hasRouteAccess(user?.role, page.href)
    )
      .slice(0, MAX_PAGES)
      .map((page) => ({
        key: `page-${page.href}`,
        label: page.label,
        detail: page.description,
        href: page.href,
        kind: "page",
      }));

    return [
      ...userItems,
      ...pageItems,
      {
        key: "all",
        label: `See all results for "${trimmed}"`,
        detail: "Search users and dashboard areas",
        href: `/search?q=${encodeURIComponent(trimmed)}`,
        kind: "all",
      },
    ];
  }, [query, users, user?.role]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [suggestions.length, query]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const active = suggestions[activeIndex];
    go(active ? active.href : `/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (suggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) =>
        index <= 0 ? suggestions.length - 1 : index - 1
      );
    }
  };

  const showPanel = open && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative">
      <form onSubmit={handleSubmit} role="search">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search users, employees, tickets, analytics..."
          className="pl-10 bg-background"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="global-search-suggestions"
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `global-search-option-${activeIndex}` : undefined
          }
          autoComplete="off"
        />
      </form>

      {showPanel && (
        <ul
          id="global-search-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-96 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {suggestions.map((item, index) => (
            <li
              key={item.key}
              id={`global-search-option-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => go(item.href)}
              className={`flex cursor-pointer items-center gap-3 rounded-sm px-3 py-2 text-sm ${
                index === activeIndex ? "bg-muted" : ""
              }`}
            >
              {item.kind === "user" ? (
                <UserIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
              ) : item.kind === "page" ? (
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              ) : (
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0">
                <div className="truncate font-medium">{item.label}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {item.detail}
                </div>
              </div>
            </li>
          ))}
          {loading && (
            <li
              role="presentation"
              className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground"
            >
              <Loader2 className="h-3 w-3 animate-spin" />
              Searching users...
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
