"use client";

import Link from "next/link";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";

export function AccountNav() {
  return (
    <>
      <Show when="signed-in">
        <Link href="/account" className="rounded-full px-2 py-1 hover:bg-white/70 hover:text-cobalt-deep">
          Saved
        </Link>
        <UserButton />
      </Show>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className="btn-glass btn-sm">
            Sign in
          </button>
        </SignInButton>
      </Show>
    </>
  );
}
