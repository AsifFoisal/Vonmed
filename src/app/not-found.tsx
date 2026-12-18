"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ArrowLeft, Stethoscope } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function NotFoundPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      query.trim()
        ? `/doctors?search=${encodeURIComponent(query.trim())}`
        : "/doctors"
    );
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-20">
        <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Stethoscope className="h-7 w-7" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            404 — Page Not Found
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-foreground">
            We couldn&apos;t locate that page
          </h1>
          <p className="mt-2 text-sm text-muted">
            Search directly for a verified Bangladeshi specialist or return to our
            care directory.
          </p>

          <form onSubmit={onSearch} className="mt-6 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search doctor, condition, or clinic..."
                className="pl-9"
                aria-label="Search specialists"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" asChild>
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Go Home
              </Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/ai-assistant">AI Health Assistant</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
