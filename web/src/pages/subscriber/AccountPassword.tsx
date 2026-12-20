import { KeyRound } from "lucide-react";
import { navigation } from "../../lib/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { proxyApi } from "../../api";
import { Card, CardContent, CardHeader } from "../../components/ui";

export interface PasswordProps {
  subToken: string;
  loginName: string;
  onSignIn: (token: string, login: string) => void;
}

export function AccountPassword({ subToken, loginName, onSignIn }: PasswordProps) {
  const field = useRef<HTMLInputElement>(null);
  navigation.useCommand(useMemo(() => ({
    id: "account.password",
    label: "修改密码",
    icon: KeyRound,
    keywords: ["设置密码", "password", "mima"],
    requiresAuth: true,
    run: () => field.current?.focus(),
  }), []));
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNote, setPasswordNote] = useState("");

  const setPassword = async (event: FormEvent) => {
    event.preventDefault();
    setSavingPassword(true);
    setPasswordNote("");
    try {
      const session = await proxyApi.setPassword(subToken, newPassword);
      onSignIn(session.sub_token, session.login);
      setNewPassword("");
      setPasswordNote("密码已保存，下次可直接用用户名或邮箱登录。");
      toast.success("密码已保存");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "设置密码失败");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="账号与密码"
        description={loginName ? `当前登录名：${loginName}` : "为当前账户设置密码，下次可直接用用户名或邮箱登录。"}
      />
      <CardContent>
        <form onSubmit={setPassword} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <label htmlFor="new-password" className="mb-1 block text-sm text-[#b4b4b4]">新密码（至少 8 位）</label>
            <input ref={field} id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={128}
              value={newPassword} onChange={(event) => setNewPassword(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-white/15 bg-[#171717] px-3 text-base" required />
          </div>
          <button type="submit" disabled={savingPassword || newPassword.length < 8}
            className="min-h-11 rounded-lg bg-white px-4 text-sm font-medium text-[#171717] disabled:opacity-50">
            {savingPassword ? "保存中…" : "设置密码"}
          </button>
        </form>
        {passwordNote && <p role="status" className="mt-2 text-sm text-[#75d6b2]">{passwordNote}</p>}
      </CardContent>
    </Card>
  );
}
