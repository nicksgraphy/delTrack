import { ImageResponse } from "next/og";

export const size = {
  width: 512,
  height: 512,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #fde047 0%, #fbbf24 50%, #fb923c 100%)",
          borderRadius: 112,
        }}
      >
        <svg width="290" height="290" viewBox="0 0 64 64" fill="none">
          <path
            d="M12 18L32 8L52 18V46L32 56L12 46V18Z"
            fill="#FFFFFF"
            stroke="#111113"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path d="M12 18L32 28L52 18" stroke="#111113" strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M32 28V56" stroke="#111113" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M22 13L42 23" stroke="#F97316" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
