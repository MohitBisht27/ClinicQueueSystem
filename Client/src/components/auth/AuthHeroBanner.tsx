import authLeavesBg from "@/assets/auth-leaves-bg.jpg";

export function AuthHeroBanner() {
  return (
    <div className="relative h-56 sm:h-60 w-full overflow-hidden select-none">
      <img
        src={authLeavesBg}
        alt="Botanical green leaves background"
        className="h-full w-full object-cover object-center scale-105"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#07221b]/45 via-[#0b2f26]/35 to-[#062019]/55"
      />

      {/* Centered white emblem on the dark foliage header */}
      <div className="absolute inset-0 -top-4 flex items-center justify-center">
        <div
          className="flex flex-col items-center gap-1.5"
          aria-label="Clinic Queue System"
        >
          <svg
            viewBox="0 0 80 80"
            className="size-16 text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="14"
              y="14"
              width="52"
              height="52"
              rx="16"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              d="M36 26C36 24.8954 36.8954 24 38 24H42C43.1046 24 44 24.8954 44 26V34H52C53.1046 34 54 34.8954 54 36V40C54 41.1046 53.1046 42 52 42H44V50C44 51.1046 43.1046 52 42 52H38C36.8954 52 36 51.1046 36 50V42H28C26.8954 42 26 41.1046 26 40V36C26 34.8954 26.8954 34 28 34H36V26Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </div>

      {/* Smooth asymmetrical bottom wave matching reference design */}
      <svg
        aria-hidden="true"
        viewBox="0 0 430 92"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-px left-0 h-20 w-full"
      >
        <path
          d="M0,48 C95,96 205,74 310,32 C360,12 400,4 430,2 L430,92 L0,92 Z"
          fill="#ffffff"
        />
      </svg>
    </div>
  );
}
