import { useChatStore } from "./chat-store";
import { useThemeStore } from "../../stores/theme-store";

function AsideRight() {
    console.log("AsideRight");
  const messagesLength = useChatStore((state) => state.messages.length);
  const theme = useThemeStore((state) => state.theme);
  const isDark = theme === "midnight";

  return <aside className="hidden md:flex flex-col rounded-2xl bg-surface-raised border border-secondary-200 p-4 text-xs text-secondary-600 gap-4">
    <div>
      <h2 className="text-[13px] font-medium text-secondary-800">Session overview</h2>
      <p className="mt-1">
        Your messages appear on the right, AI responses on the left. Use the input below to
        keep the conversation flowing.
      </p>
    </div>
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-xl bg-surface-inset px-3 py-2">
        <p className="text-[11px] text-secondary-500">Messages</p>
        <p className="mt-1 text-sm font-semibold text-secondary-800">
          {messagesLength.toString().padStart(2, '0')}
        </p>
      </div>
      <div className="rounded-xl bg-surface-inset px-3 py-2">
        <p className="text-[11px] text-secondary-500">Theme</p>
        <p className="mt-1 text-sm font-semibold text-secondary-800">
          {isDark ? 'Dark' : 'Light'}
        </p>
      </div>
    </div>
    <div className="mt-auto space-y-1.5">
      <p className="font-medium text-[13px] text-secondary-800">Tips</p>
      <ul className="space-y-1.5">
        <li>Ask follow-up questions to refine answers.</li>
        <li>Use natural language; no special syntax needed.</li>
        <li>Your theme preference is saved for next time.</li>
      </ul>
    </div>
  </aside>
}

export default AsideRight;