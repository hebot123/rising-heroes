import React from "react";
const coin = (
  <g stroke="#be7331" strokeWidth="2.4">
    <circle r="20" fill="#ffbd35" />
    <circle r="15" fill="#ffdf65" stroke="#e69730" />
    <path
      d="M0 -10V10M6 -6Q-6 -11 -6 -4T0 0Q8 0 5 6Q3 10 -6 6"
      strokeWidth="3"
      fill="none"
    />
  </g>
);
const art = {
  wallet: (
    <g transform="rotate(-8 48 50)" stroke="#365d5d">
      <rect x="10" y="25" width="69" height="56" rx="10" fill="#3fac95" />
      <path fill="#fff7e6" d="M20 36V30H76V50H20" />
      <path fill="#9adb81" d="M21 35L38 9 77 35V45Z" />
      <path fill="#b9ef95" d="M36 36L63 11 83 37V46Z" />
      <rect x="10" y="35" width="72" height="49" rx="10" fill="#61d6b9" />
      <path d="M19 43H74M19 76H73" stroke="#dcffdb" strokeDasharray="4 6" />
      <rect x="58" y="49" width="30" height="20" rx="7" fill="#239f90" />
      <circle cx="68" cy="59" r="5" fill="#ffdc60" />
    </g>
  ),
  bank: (
    <g stroke="#89465f">
      <g transform="translate(44 21) scale(.79)">{coin}</g>
      <path d="M82 58Q98 49 89 44T87 54" fill="none" />
      <path
        fill="#ffa6bf"
        d="M18 44Q28 25 54 30Q91 31 83 65L78 83H65L62 76Q44 80 34 75L31 83H19L18 69Q10 66 12 48Z"
      />
      <path d="M23 44Q21 24 27 25Q42 29 41 38" fill="#ffb6c7" />
      <path d="M47 37L61 39" />
      <ellipse cx="15" cy="57" rx="11" ry="10" fill="#ff82a3" />
      <path d="M11 55V59M18 55V59" />
      <circle cx="34" cy="50" r="3" fill="#673150" />
      <ellipse cx="42" cy="59" rx="7" ry="4" fill="#f981a4" stroke="none" />
      <path d="M65 45Q72 47 73 52" stroke="#ffdee5" strokeWidth="5" />
    </g>
  ),
  gold: (
    <g stroke="#bf7631">
      {[71, 60, 49, 38].map((y) => (
        <g key={y} transform={"translate(36 " + y + ")"}>
          <path d="M-27 -9V3A27 9 0 0 0 27 3V-9" fill="#ffbd36" />
          <ellipse cy="-9" rx="27" ry="9" fill="#ffe37c" />
          <path d="M-14 3v5M-5 5v5" stroke="#ffe77a" />
        </g>
      ))}
      <g transform="translate(64 62) rotate(15) scale(1.15)">{coin}</g>
      <path
        d="M74 6Q75 18 86 19Q76 20 74 32Q71 20 62 19Q72 17 74 6"
        fill="#ffda53"
        strokeWidth="2"
      />
    </g>
  ),
  bed: (
    <g stroke="#835273">
      <path d="M9 79V25Q9 18 16 18H61Q68 18 68 25V72H19V79Z" fill="#ffb07e" />
      <rect x="18" y="30" width="43" height="24" rx="8" fill="white" />
      <path d="M9 64L15 45H69L86 64Z" fill="#c6aaf9" />
      <path d="M9 60H86V83H77V74H18V83H9Z" fill="#ffaebf" />
      <path d="M33 48l-4 9M56 48l4 9" stroke="#fff" />
    </g>
  ),
  brush: (
    <g transform="rotate(33 48 48)" stroke="#336c86">
      <rect x="36" y="8" width="23" height="28" rx="4" fill="white" />
      <path d="M45 15H58M45 23H58" />
      <rect x="30" y="8" width="11" height="75" rx="5" fill="#8addf3" />
      <rect x="27" y="42" width="17" height="44" rx="8" fill="#59c6ed" />
      <path d="M35 51V68" stroke="white" />
    </g>
  ),
  plant: (
    <g stroke="#497358">
      <path d="M49 61Q48 34 38 23M49 55L67 29" fill="none" />
      <path
        d="M45 44Q11 48 9 12Q47 9 45 44M55 38Q53 7 83 7Q86 35 55 38"
        fill="#91d56f"
      />
      <path
        d="M46 55Q25 59 20 39Q43 34 46 55M53 53Q62 33 85 38Q80 60 53 53"
        fill="#65c484"
      />
      <g stroke="#985949">
        <path fill="#ff9579" d="M22 57H74L66 86H30Z" />
        <rect x="17" y="52" width="62" height="12" rx="5" fill="#ffbe96" />
        <path d="M39 72v2M57 72v2M45 75q3 5 6 0" fill="none" />
      </g>
    </g>
  ),
};
export default function Art({ name }) {
  return (
    <svg
      className="art"
      aria-hidden="true"
      viewBox="0 0 96 96"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art[name]}
    </svg>
  );
}
