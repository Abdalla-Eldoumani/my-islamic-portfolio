import { Head, Html, Main, NextScript } from "next/document";
import { hourNow } from "@/lib/hour";

// Before anything is painted: says that scripts run, so the things to press can show, and which light it is
// outside, so the wall never changes under the reader's eyes.
const START = `var d=document.documentElement;d.dataset.scripted="";d.dataset.hour=(${hourNow.toString()})(new Date(),Intl.DateTimeFormat().resolvedOptions().timeZone)`;

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <script dangerouslySetInnerHTML={{ __html: START }} />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#151515" />
        <meta name="author" content="Abdalla Eldoumani" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
