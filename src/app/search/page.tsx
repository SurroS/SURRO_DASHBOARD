"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search as SearchIcon, Users, ArrowRight } from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import RouteGuard from "@/components/RouteGuard";
import MainLayout from "@/layouts/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { adminService } from "@/lib/api";
import type { User } from "@/lib/api/types";
import { useAuth } from "@/lib/auth";
import { hasRouteAccess } from "@/lib/routes";
import { SEARCHABLE_PAGES, matchesPage } from "@/lib/searchPages";
import {
  getRoleLabel,
  getUserName,
  getUserProfilePicture,
  getUserSearchText,
  getUserUsername,
} from "@/lib/userDisplay";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const queryParam = (searchParams.get("q") ?? "").trim();
  const [query, setQuery] = useState(queryParam);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);

  useEffect(() => {
    setQuery(queryParam);
  }, [queryParam]);

  useEffect(() => {
    const term = queryParam.trim();
    if (!term) {
      setUsers([]);
      setUsersError(null);
      return;
    }
    let cancelled = false;
    setLoadingUsers(true);
    setUsersError(null);
    adminService
      .getUsers({ page: 1, limit: 50, search: term })
      .then((response) => {
        if (cancelled) return;
        // Older servers may ignore `search`; filter client-side as a fallback.
        const needle = term.toLowerCase();
        setUsers(
          response.data.filter(
            (item) =>
              item.role !== "ADMIN" &&
              getUserSearchText(item).includes(needle)
          )
        );
      })
      .catch(() => {
        if (cancelled) return;
        setUsersError("Could not search users right now.");
      })
      .finally(() => {
        if (!cancelled) setLoadingUsers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [queryParam]);

  const matchedPages = useMemo(() => {
    const term = queryParam.toLowerCase();
    if (!term) return [];
    return SEARCHABLE_PAGES.filter(
      (page) => matchesPage(page, term) && hasRouteAccess(user?.role, page.href)
    );
  }, [queryParam, user?.role]);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = query.trim();
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">Search</h1>
        <p className="text-muted-foreground">
          Search users by name, username or email, or jump to any dashboard area.
        </p>
      </div>

      <form onSubmit={submitSearch} className="relative max-w-xl">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search users, employees, tickets, audits..."
          className="pl-10"
        />
      </form>

      {!queryParam ? (
        <p className="text-sm text-muted-foreground">
          Enter a search term to see matching users and dashboard areas.
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Users
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loadingUsers ? (
                <div className="flex items-center gap-2 p-6 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching users...
                </div>
              ) : usersError ? (
                <p className="p-6 text-sm text-red-600">{usersError}</p>
              ) : users.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">
                  No users match “{queryParam}”.
                </p>
              ) : (
                <ul className="divide-y">
                  {users.map((item) => {
                    const picture = getUserProfilePicture(item);
                    const username = getUserUsername(item);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/user-management/${item.id}`)
                          }
                          className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted"
                        >
                          {picture ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={picture}
                              alt={getUserName(item)}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                              {getUserName(item).charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">
                              {getUserName(item)}
                            </span>
                            <span className="block truncate text-sm text-muted-foreground">
                              {username ? `@${username} · ` : ""}
                              {item.email || "No email"}
                            </span>
                          </span>
                          <Badge variant="secondary">
                            {getRoleLabel(item.role)}
                          </Badge>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dashboard areas</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {matchedPages.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">
                  No dashboard areas match “{queryParam}”.
                </p>
              ) : (
                <ul className="divide-y">
                  {matchedPages.map((page) => (
                    <li key={page.href}>
                      <button
                        type="button"
                        onClick={() => router.push(page.href)}
                        className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{page.label}</span>
                          <span className="block text-sm text-muted-foreground">
                            {page.description}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <Suspense
            fallback={
              <div className="p-6 text-muted-foreground">Loading search...</div>
            }
          >
            <SearchContent />
          </Suspense>
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
