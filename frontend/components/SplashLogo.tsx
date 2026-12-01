"use client";

import React, { useEffect, useState } from "react";

/**
 * Puffy cloud SkyB SVG badge extracted from skyb-cart-animation.html.
 * Rendered permanently in the Navbar top-left corner.
 */
export function SkyBCloudLogo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="254 220 172 74"
      role="img"
      aria-label="skyB"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="#26466d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M280 286Q262 286 262 266A18 18 0 0 1 278 248A24 24 0 0 1 312 232A28 28 0 0 1 366 232A24 24 0 0 1 402 250A18 18 0 0 1 418 268Q418 286 400 286Z"
          fill="#fff"
        />
        <path d="M270 276Q268 270 272 266" fill="none" stroke="#cfe8ff" strokeWidth="3" />
        <g
          strokeWidth="3"
          paintOrder="stroke"
          style={{
            fontFamily:
              "'Fredoka','Baloo 2','Nunito','Arial Rounded MT Bold','Trebuchet MS',sans-serif",
            fontWeight: 800,
            fontSize: "46px",
          }}
        >
          <text x="277" y="277" textLength="28" lengthAdjust="spacingAndGlyphs" fill="#ff6b6b">
            S
          </text>
          <text x="309" y="277" textLength="27" lengthAdjust="spacingAndGlyphs" fill="#ffbe0b">
            k
          </text>
          <text x="340" y="277" textLength="26" lengthAdjust="spacingAndGlyphs" fill="#3ddc97">
            y
          </text>
          <text x="370" y="277" textLength="33" lengthAdjust="spacingAndGlyphs" fill="#38b6ff">
            B
          </text>
        </g>
      </g>
    </svg>
  );
}

/**
 * 2.2s Cart-to-Cloud intro splash on initial site load.
 * Gated by sessionStorage.getItem('skyb_intro_seen') with a Skip button.
 */
export default function SplashLogo() {
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  const dismiss = () => {
    try {
      sessionStorage.setItem("skyb_intro_seen", "1");
    } catch {
      // ignore storage errors
    }
    setFadingOut(true);
    setTimeout(() => {
      setVisible(false);
    }, 300);
  };

  useEffect(() => {
    try {
      if (sessionStorage.getItem("skyb_intro_seen")) {
        return;
      }
    } catch {
      return;
    }

    setVisible(true);
    const timer = setTimeout(() => {
      dismiss();
    }, 2200);

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      id="skyb-splash-overlay"
      role="dialog"
      aria-label="SkyB Intro Animation"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#eaf6fd]/95 backdrop-blur-sm p-4 transition-opacity duration-300 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="w-[min(92vw,680px)]">
        <svg viewBox="0 0 680 420" role="img" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto block overflow-hidden">
          <title>SkyB shopping cart animation</title>
          <desc>
            A yellow shopping cart rolls in from the left, a baby bottle, gift box, teddy bear, toy
            blocks and rubber duck drop into it one by one, then a cloud-shaped label with SkyB
            written on it pops onto the front of the cart before rolling off.
          </desc>
          <defs>
            <style>{`
              .cartX{transform-origin:340px 366px;animation:cx 2.2s 1 forwards}
              @keyframes cx{0%{transform:translateX(-760px) rotate(0deg);animation-timing-function:cubic-bezier(.2,.8,.3,1)}11%{transform:translateX(16px) rotate(2.5deg)}14%{transform:translateX(0) rotate(0deg)}84%{transform:translateX(0) rotate(0deg);animation-timing-function:cubic-bezier(.6,0,.9,.4)}97%,100%{transform:translateX(820px) rotate(0deg)}}
              .wh{animation:wh 2.2s 1 forwards}
              @keyframes wh{0%{transform:rotate(0deg);animation-timing-function:cubic-bezier(.2,.8,.3,1)}11%{transform:rotate(1500deg)}84%{transform:rotate(1500deg);animation-timing-function:cubic-bezier(.6,0,.9,.4)}97%,100%{transform:rotate(3200deg)}}
              .it{transform-box:fill-box;transform-origin:50% 100%;animation:2.2s 1 forwards}
              .d1{animation-name:d1}.d2{animation-name:d2}.d3{animation-name:d3}.d4{animation-name:d4}.d5{animation-name:d5}
              @keyframes d1{0%,14%{transform:translateY(-320px) rotate(-10deg) scale(1,1);animation-timing-function:cubic-bezier(.5,0,1,.7)}19%{transform:translateY(0) rotate(0deg) scale(1.1,.86)}21%{transform:translateY(-16px) rotate(0deg) scale(.97,1.05)}23%,100%{transform:translateY(0) rotate(0deg) scale(1,1)}}
              @keyframes d2{0%,20%{transform:translateY(-320px) rotate(-10deg) scale(1,1);animation-timing-function:cubic-bezier(.5,0,1,.7)}25%{transform:translateY(0) rotate(0deg) scale(1.1,.86)}27%{transform:translateY(-16px) rotate(0deg) scale(.97,1.05)}29%,100%{transform:translateY(0) rotate(0deg) scale(1,1)}}
              @keyframes d3{0%,26%{transform:translateY(-320px) rotate(-10deg) scale(1,1);animation-timing-function:cubic-bezier(.5,0,1,.7)}31%{transform:translateY(0) rotate(0deg) scale(1.1,.86)}33%{transform:translateY(-16px) rotate(0deg) scale(.97,1.05)}35%,100%{transform:translateY(0) rotate(0deg) scale(1,1)}}
              @keyframes d4{0%,32%{transform:translateY(-320px) rotate(-10deg) scale(1,1);animation-timing-function:cubic-bezier(.5,0,1,.7)}37%{transform:translateY(0) rotate(0deg) scale(1.1,.86)}39%{transform:translateY(-16px) rotate(0deg) scale(.97,1.05)}41%,100%{transform:translateY(0) rotate(0deg) scale(1,1)}}
              @keyframes d5{0%,38%{transform:translateY(-320px) rotate(-10deg) scale(1,1);animation-timing-function:cubic-bezier(.5,0,1,.7)}43%{transform:translateY(0) rotate(0deg) scale(1.1,.86)}45%{transform:translateY(-16px) rotate(0deg) scale(.97,1.05)}47%,100%{transform:translateY(0) rotate(0deg) scale(1,1)}}
              .lb{transform-box:fill-box;transform-origin:50% 50%;animation:lb 2.2s 1 forwards}
              @keyframes lb{0%,47%{transform:scale(0) rotate(-14deg)}52%{transform:scale(1.2) rotate(4deg)}55%{transform:scale(.93) rotate(-1deg)}58%,100%{transform:scale(1) rotate(0deg)}}
              .lh{transform-box:fill-box;transform-origin:50% 100%;animation:lh 2.2s 1 forwards}
              @keyframes lh{0%,60%{transform:translateY(0)}63%{transform:translateY(-9px)}66%,100%{transform:translateY(0)}}
              .sp{transform-box:fill-box;transform-origin:center;animation:sp 2.2s 1 forwards}
              @keyframes sp{0%,48%{opacity:0;transform:scale(0) rotate(0deg)}54%{opacity:1;transform:scale(1.3) rotate(45deg)}58%{transform:scale(.8) rotate(45deg)}62%{transform:scale(1.2) rotate(45deg)}66%{transform:scale(.9) rotate(45deg)}80%{opacity:1;transform:scale(1) rotate(45deg)}84%,100%{opacity:0;transform:scale(0) rotate(45deg)}}
              .f{font-family:'Fredoka','Baloo 2','Nunito','Arial Rounded MT Bold','Trebuchet MS',sans-serif;font-weight:800;font-size:46px}
              @media (prefers-reduced-motion:reduce){*{animation:none!important}.sp{opacity:1}}
            `}</style>
          </defs>
          <g className="cartX" stroke="#26466d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
            <ellipse cx="340" cy="372" rx="200" ry="10" fill="#26466d" opacity=".18" stroke="none" />
            <path d="M152 168L112 98L66 98" fill="none" strokeWidth="17" />
            <path d="M152 168L112 98L66 98" fill="none" stroke="#3b82d6" strokeWidth="9" />
            <path d="M205 300L205 336M475 300L475 336" fill="none" strokeWidth="11" />
            <path d="M205 300L205 336M475 300L475 336" fill="none" stroke="#9db4cc" strokeWidth="5" />
            <g className="wh" style={{ transformOrigin: "205px 338px" }}>
              <circle cx="205" cy="338" r="28" fill="#3b82d6" />
              <path d="M205 316L205 360M183 338L227 338M189 322L221 354M221 322L189 354" fill="none" strokeWidth="3" />
              <circle cx="205" cy="338" r="10" fill="#cfe8ff" />
            </g>
            <g className="wh" style={{ transformOrigin: "475px 338px" }}>
              <circle cx="475" cy="338" r="28" fill="#3b82d6" />
              <path d="M475 316L475 360M453 338L497 338M459 322L491 354M491 322L459 354" fill="none" strokeWidth="3" />
              <circle cx="475" cy="338" r="10" fill="#cfe8ff" />
            </g>
            <path d="M150 160L530 160L520.5 198L159.5 198Z" fill="#d9960d" />
            <g className="it d2">
              <g transform="rotate(-10 205 200)">
                <path d="M197 130Q205 100 213 130Z" fill="#ffd9b8" />
                <rect x="191" y="126" width="28" height="12" rx="4" fill="#ff8fb1" />
                <rect x="189" y="138" width="32" height="96" rx="10" fill="#fff" />
                <path d="M195 154h10M195 164h10M195 174h10" fill="none" stroke="#6ccbf5" strokeWidth="2.6" />
              </g>
            </g>
            <g className="it d3">
              <g transform="rotate(5 337 190)">
                <rect x="312" y="150" width="50" height="66" rx="4" fill="#ff8fb1" />
                <rect x="332" y="150" width="10" height="66" fill="#fff6e5" strokeWidth="2.5" />
                <circle cx="327" cy="144" r="9" fill="#fff6e5" strokeWidth="3" />
                <circle cx="347" cy="144" r="9" fill="#fff6e5" strokeWidth="3" />
                <circle cx="337" cy="150" r="4.5" fill="#fff6e5" strokeWidth="2.5" />
              </g>
            </g>
            <g className="it d1">
              <circle cx="252" cy="114" r="11" fill="#c98d55" />
              <circle cx="298" cy="114" r="11" fill="#c98d55" />
              <ellipse cx="275" cy="200" rx="36" ry="36" fill="#d9a066" />
              <ellipse cx="275" cy="206" rx="20" ry="24" fill="#f2d3ae" stroke="none" />
              <ellipse cx="240" cy="188" rx="11" ry="20" transform="rotate(20 240 188)" fill="#d9a066" />
              <ellipse cx="310" cy="188" rx="11" ry="20" transform="rotate(-20 310 188)" fill="#d9a066" />
              <circle cx="275" cy="140" r="30" fill="#d9a066" />
              <ellipse cx="275" cy="150" rx="13" ry="10" fill="#f2d3ae" />
              <ellipse cx="275" cy="145" rx="4.5" ry="3.3" fill="#26466d" stroke="none" />
              <circle cx="264" cy="134" r="2.8" fill="#26466d" stroke="none" />
              <circle cx="286" cy="134" r="2.8" fill="#26466d" stroke="none" />
              <path d="M270 154q5 4 10 0" fill="none" strokeWidth="2" />
              <path d="M275 170l-12-7v14zM275 170l12-7v14z" fill="#4fb3ea" strokeWidth="2.5" />
            </g>
            <g className="it d4">
              <rect x="385" y="158" width="42" height="56" rx="5" fill="#ffd166" />
              <text className="f" x="406" y="192" textAnchor="middle" fontSize="26" fill="#26466d" stroke="none">
                A
              </text>
              <g transform="rotate(-8 409 137)">
                <rect x="392" y="120" width="34" height="34" rx="4" fill="#8fd3f4" />
                <text className="f" x="409" y="146" textAnchor="middle" fontSize="22" fill="#26466d" stroke="none">
                  B
                </text>
              </g>
            </g>
            <g className="it d5">
              <g transform="translate(-12,0)">
                <path d="M452 196q-12-10-6-22q10 5 14 14Z" fill="#ffd84d" />
                <ellipse cx="482" cy="200" rx="30" ry="22" fill="#ffd84d" />
                <ellipse cx="478" cy="198" rx="14" ry="9" fill="#f5c22b" strokeWidth="2.5" />
                <circle cx="503" cy="168" r="15" fill="#ffd84d" />
                <path d="M516 170q13 0 11 7q-8 4-13-2Z" fill="#ff9a3c" strokeWidth="2.5" />
                <circle cx="507" cy="164" r="2.4" fill="#26466d" stroke="none" />
              </g>
            </g>
            <path d="M159.5 198L520.5 198L495 300L185 300Z" fill="#ffc531" />
            <path
              d="M204.6 208L223.8 296M249.8 208L262.5 296M294.9 208L301.3 296M385.1 208L378.8 296M430.3 208L417.5 296M475.4 208L456.3 296"
              fill="none"
              stroke="#e8a21a"
              strokeWidth="3.5"
              opacity=".85"
            />
            <path d="M156 199L524 199" fill="none" strokeWidth="17" />
            <path d="M156 199L524 199" fill="none" stroke="#f0a500" strokeWidth="9" />
            <path d="M148 160L532 160" fill="none" strokeWidth="7" />
            <path d="M148 160L532 160" fill="none" stroke="#ffd35c" strokeWidth="3" />
            <g className="lb">
              <path
                d="M280 286Q262 286 262 266A18 18 0 0 1 278 248A24 24 0 0 1 312 232A28 28 0 0 1 366 232A24 24 0 0 1 402 250A18 18 0 0 1 418 268Q418 286 400 286Z"
                fill="#fff"
              />
              <path d="M270 276Q268 270 272 266" fill="none" stroke="#cfe8ff" strokeWidth="3" />
              <g strokeWidth="3" paintOrder="stroke">
                <text className="f lh" x="277" y="277" textLength="28" lengthAdjust="spacingAndGlyphs" fill="#ff6b6b">
                  S
                </text>
                <text className="f lh" style={{ animationDelay: ".04s" }} x="309" y="277" textLength="27" lengthAdjust="spacingAndGlyphs" fill="#ffbe0b">
                  k
                </text>
                <text className="f lh" style={{ animationDelay: ".08s" }} x="340" y="277" textLength="26" lengthAdjust="spacingAndGlyphs" fill="#3ddc97">
                  y
                </text>
                <text className="f lh" style={{ animationDelay: ".12s" }} x="370" y="277" textLength="33" lengthAdjust="spacingAndGlyphs" fill="#38b6ff">
                  B
                </text>
              </g>
            </g>
            <g strokeWidth="1.5" fill="#ffd84d">
              <g transform="translate(252,222)">
                <path className="sp" d="M0-10L3-3L10 0L3 3L0 10L-3 3L-10 0L-3-3Z" />
              </g>
              <g transform="translate(430,226)">
                <path className="sp" style={{ animationDelay: ".05s" }} fill="#ff8fb1" d="M0-9L2.7-2.7L9 0L2.7 2.7L0 9L-2.7 2.7L-9 0L-2.7-2.7Z" />
              </g>
              <g transform="translate(340,214)">
                <path className="sp" style={{ animationDelay: ".1s" }} fill="#6ccbf5" d="M0-8L2.4-2.4L8 0L2.4 2.4L0 8L-2.4 2.4L-8 0L-2.4-2.4Z" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      <button
        type="button"
        onClick={dismiss}
        className="mt-4 px-5 py-2 rounded-full bg-[#00668a] text-white font-label-md font-bold text-sm shadow-[0_4px_0_#004965] active:translate-y-[1px] active:shadow-[0_2px_0_#004965] transition-all cursor-pointer"
      >
        Skip Intro
      </button>
    </div>
  );
}
