import type { PageConfig } from "next";
import Head from "next/head";
import { Names } from "@/rooms/top";

export const config: PageConfig = { unstable_runtimeJS: false };

export default function NotFound() {
  return (
    <>
      <Head>
        <title>This page isn’t here</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main className="top">
        <div className="whose">
          <h1>This page isn’t here</h1>
          <p>
            There may be a mistake in the address. Everything is on one page, and these names lead to it.
          </p>
        </div>
        <Names />
      </main>
    </>
  );
}
