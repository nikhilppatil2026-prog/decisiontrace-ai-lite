import React, { useState } from "react";

const EXECUTIVE_AVATARS: Array<{ match: string; src: string }> = [
  {
    match: "elena vance",
    src: "/src/assets/images/avatar_elena_vance_1796710525022.jpg",
  },
  {
    match: "marcus sterling",
    src: "/src/assets/images/avatar_marcus_sterling_1796710524578.jpg",
  },
  {
    match: "david chen",
    src: "/src/assets/images/avatar_david_chen_1796710525027.jpg",
  },
  {
    match: "priya nair",
    src: "/src/assets/images/avatar_priya_nair_1796710524411.jpg",
  },
];

function getInitials(name: string): string {
  const clean = name.split("·")[0].trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface ExecutiveAvatarProps {
  name: string;
  size?: "sm" | "md";
}

export const ExecutiveAvatar: React.FC<ExecutiveAvatarProps> = ({
  name,
  size = "sm",
}) => {
  const [imgError, setImgError] = useState(false);
  const lower = name.toLowerCase();
  const matched = EXECUTIVE_AVATARS.find((item) => lower.includes(item.match));
  const dims = size === "md" ? "w-9 h-9 text-xs" : "w-7 h-7 text-[11px]";

  if (!matched || imgError) {
    return (
      <div
        className={`${dims} rounded-full bg-slate-800 text-cyan-300 font-semibold flex items-center justify-center shrink-0 border border-white/15`}
        title={name}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={matched.src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${dims} rounded-full object-cover shrink-0 border border-white/15 bg-slate-900`}
    />
  );
};
