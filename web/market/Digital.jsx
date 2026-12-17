import React from "react";
import { RadialFillButton, PortalLink } from "@lyco-team/lilyco-ui";
import { ShieldCheck, Wallet } from "lucide-react";
export const autoKinds = ["虚拟卡密", "软件授权", "数字资源"];
export const kinds = ["实物", ...autoKinds, "数字服务", "技术服务"];
export function DigitalFields({ kind, edit }) {
  const auto = autoKinds.includes(kind);
  return (
    <div className="stack digital" key={kind}>
      <b>
        <ShieldCheck size={18} />{" "}
        {auto ? "付款后自动交付 · 一件库存" : "接单后由卖家交付"}
      </b>
      {auto && (
        <label>
          私密交付内容
          <textarea
            name="secret"
            rows={3}
            required
            maxLength={2000}
            autoComplete="off"
            placeholder={
              kind === "数字资源"
                ? "HTTPS 下载地址和提取说明"
                : "请填写一份全新的卡密或授权码"
            }
          />
        </label>
      )}
      <small>
        {auto
          ? "交付内容加密保存。编辑时需重新填写，退款后必须换新才能再次出售。"
          : "请写明服务内容、期限及验收条件。代充类需核实授权，通过审核后才可交易。"}
      </small>
      <label>
        {auto ? "有效期与适用范围" : "预计交付时间"}
        <input
          name="validity"
          required
          maxLength={70}
          defaultValue={edit?.validity}
          placeholder={auto ? "例如 激活后 30 天有效" : "例如 拍下后 24 小时内"}
        />
      </label>
      <label>
        验收与售后
        <input
          required
          name="support"
          maxLength={200}
          defaultValue={edit?.support}
          placeholder="写明如何核验、未交付如何退款"
        />
      </label>
    </div>
  );
}
export function WalletSummary({ uid, summary }) {
  const w = summary || {};
  return (
    <section className="summary">
      <div className="line">
        <Wallet size={20} />
        集友 {String(uid).padStart(4, "0")} · Lilyco 钱包
        <span />
        <PortalLink href="/#/wallet">钱包充值 ↗</PortalLink>
      </div>
      {w.security_alert && (
        <p role="alert" className="note">
          近期检测到多次密码登录失败。若非本人操作，请及时检查账号。
          <a href="/account/?from=password">管理密码 ↗</a>
        </p>
      )}
      {w.check?.failed === 1 && (
        <p role="alert" className="note">
          积分对账发现差异，集市已暂停扣款与结算。退款仍可处理。
        </p>
      )}
      <div className="money">
        {[
          ["可用实付积分", w.paid],
          ["赠送积分", w.bonus],
          ["订单暂存", w.held],
          ["累计卖出净收入", w.income],
        ].map(([name, v]) => (
          <div key={name}>
            <small>{name}</small>
            <b>{v ?? "—"}</b>
          </div>
        ))}
      </div>
      <small>
        卖出净收入已计入站内积分。暂存积分不计入可用余额，赠送积分不能用于集市。
      </small>
      {w.check && (
        <small className="auditState">
          <ShieldCheck size={15} />
          上次积分对账 ·{" "}
          {new Date(w.check.checked * 1000).toLocaleString("zh-CN")} ·{" "}
          {w.check.failed ? "需核查" : "无差异"}
        </small>
      )}
    </section>
  );
}
export function Verify({ panel, busy, retry }) {
  return (
    <div className="stack">
      <b>{panel.title}</b>
      <h2>本次支付 {panel.price} 积分</h2>
      <p className="note">
        大额、密集交易或异常登录后需要再次登录。当前尚未扣款。请在 5
        分钟内用同一账号重新登录，回到这里确认支付。
      </p>
      <a href="/account/?from=wallet" target="_blank" rel="noopener noreferrer">
        打开 Lilyco 登录页 ↗
      </a>
      <RadialFillButton
        disabled={busy}
        className="yellow"
        fillColor="#ffc526"
        surfaceColor="#ffdf39"
        inkColor="#171911"
        hoverInkColor="#171911"
        onClick={retry}
      >
        已重新登录，确认支付
      </RadialFillButton>
    </div>
  );
}
