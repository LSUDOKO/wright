"use client";

import Link from "next/link";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";

export function AccountNav() {
  return (
    <>
      <Show when="signed-in">
        <Link href="/account" className="hover:text-stone-900 dark:hover:text-stone-100">
          Saved
        </Link>
        <UserButton />
      </Show>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className="hover:text-stone-900 dark:hover:text-stone-100">
            Sign in
          </button>
        </SignInButton>
      </Show>
    </>
  );
}
