/** Homepage FAQ. Rendered visibly by <FAQ /> and mirrored into FAQPage JSON-LD. */
export const FAQS: { q: string; a: string }[] = [
  {
    q: "Is Clipz free?",
    a: "Yes. Clipz is a free, open-source clipboard manager released under the MIT license. You can install it from the Microsoft Store or download the installer directly.",
  },
  {
    q: "How is Clipz different from Windows clipboard history (Win+V)?",
    a: "Clipz adds instant full-text search across your whole history, automatic categories (text, code, links, images), on-device OCR for copied images, timed reminders on clips, and encryption for sensitive items, all in a compact notch at the top of your screen instead of a popup.",
  },
  {
    q: "Does Clipz upload or sync my clipboard?",
    a: "No. Clipz runs 100% locally, with no account, no cloud sync and no telemetry in the app. Your clipboard history is stored in a SQLite database on your own device.",
  },
  {
    q: "Is Clipz a good Ditto alternative?",
    a: "If you want a clipboard history manager with a modern, minimal interface, instant search and built-in OCR, Clipz is a lightweight alternative to Ditto for Windows 10 and Windows 11.",
  },
  {
    q: "Which versions of Windows does Clipz support?",
    a: "Clipz works on Windows 10 and Windows 11. Windows is the primary supported platform. A macOS build for Apple Silicon is also available and is still considered experimental.",
  },
  {
    q: "How do I open Clipz?",
    a: "Press Alt + C on Windows or Cmd + Shift + C on macOS to summon the notch from anywhere. You can change the shortcut in Preferences. Use the arrow keys to move through your history, Enter to paste, and Esc to close.",
  },
  {
    q: "How does Clipz protect passwords and sensitive clips?",
    a: "Clipz detects sensitive items such as passwords and credentials, masks them in the interface and seals them with the Windows Data Protection API (DPAPI), or AES-256-GCM on macOS. Sensitive clips are also cleared from memory after 60 seconds.",
  },
];
