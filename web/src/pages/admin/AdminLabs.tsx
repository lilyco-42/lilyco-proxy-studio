import { ArrowUpRight, Sparkles, ChartNoAxesCombined } from "lucide-react";
export function Emblem() {
  return (
    <svg viewBox="0 0 200 180" width="100%" height="100%" aria-hidden="true">
      <circle cx="101" cy="91" r="76" fill="#ffdfa4" />
      <path
        d="M65 94Q37 98 45 135L32 151Q65 178 98 158Q132 179 166 145Q141 144 151 113L126 88Z"
        fill="#311f52"
      />
      <path d="M63 100Q63 146 103 146Q142 144 138 98Z" fill="#fff1d5" />
      <path d="M64 120L92 96L109 113L122 99L140 118V86H63" fill="#311f52" />
      <path
        d="M85 119v6m33-6v6m-21 6q4 4 9 0"
        stroke="#311f52"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <g transform="rotate(-9 100 98)">
        <path
          d="M43 94Q70 78 86 25Q92 2 138 24L156 18L143 45L123 37L151 96Z"
          fill="#504289"
          stroke="#211834"
          strokeWidth="5"
        />
        <path d="M57 77Q96 66 143 79L148 94H49" fill="#ef826c" />
        <ellipse cx="99" cy="96" rx="91" ry="15" fill="#30234d" />
        <path d="M104 60l5 14 14 5-14 5-5 14-5-14-14-5 14-5Z" fill="#ffdf89" />
      </g>
      <path
        fill="#fff5cc"
        d="M29 30l4 15 13 4-13 4-4 15-4-15-13-4 13-4zm146 77 4 12 11 4-11 4-4 12-4-12-11-4 11-4z"
      />
    </svg>
  );
}
export function AdminLabs() {
  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-300">
        选择一个项目单独试用。退出预览后，其他管理员和普通用户的页面保持原样。
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        {[
          {
            name: "魔女动效",
            url: "/admin/labs/witch",
            tag: "动态演示",
            icon: Sparkles,
            desc: "默认循环「月光折射」，可切换精确版与简化版，或从序幕连续播放。",
          },
          {
            name: "积分充值概览",
            url: "/admin/payments?preview=1",
            tag: "只读预览",
            icon: ChartNoAxesCombined,
            desc: "查看本页实收、订单积分和各渠道占比，可随时切回旧版。",
          },
        ].map(({ name, url, tag, icon: Icon, desc }, i) => (
          <a
            key={url}
            href={"#" + url}
            className="group overflow-hidden rounded-2xl border border-white/10 bg-[#262626] transition hover:border-[#a0e7ce]"
          >
            <div
              className={
                "flex h-48 items-center justify-center " +
                (i ? "bg-[#173835]" : "bg-[#423264]")
              }
            >
              {i ? (
                <div className="flex h-28 items-end gap-2" aria-hidden>
                  {[32, 65, 48, 85, 58, 75, 100].map((h) => (
                    <span
                      key={h}
                      className="w-4 rounded-t-md"
                      style={{
                        height: h + "%",
                        background: h === 100 ? "#f8c880" : "#8ee3c6",
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="size-40">
                  <Emblem />
                </div>
              )}
            </div>
            <div className="space-y-3 p-5">
              <div className="flex items-center gap-2 text-xs text-[#a0e7ce]">
                <Icon size={16} />
                {tag}
              </div>
              <h2 className="flex justify-between text-xl font-semibold">
                {name}
                <ArrowUpRight />
              </h2>
              <p className="text-sm text-slate-400">{desc}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
