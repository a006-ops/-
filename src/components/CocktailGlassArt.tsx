import React from 'react';

interface CocktailGlassArtProps {
  shape: 'rocks' | 'coupe' | 'highball' | 'martini' | 'flute' | 'copper';
  colorHex: string;
  className?: string;
}

export const CocktailGlassArt: React.FC<CocktailGlassArtProps> = ({
  shape,
  colorHex,
  className = 'w-14 h-16',
}) => {
  return (
    <svg
      viewBox="0 0 64 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {shape === 'rocks' && (
        <>
          <path
            d="M15 22H49L46 62C45.8 64.2 44 66 41.8 66H22.2C20 66 18.2 64.2 18 62L15 22Z"
            stroke="#292524"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M17.2 35H46.8L44.6 59.5C44.5 60.9 43.3 62 41.9 62H22.1C20.7 62 19.5 60.9 19.4 59.5L17.2 35Z"
            fill={colorHex}
            fillOpacity="0.82"
          />
          <rect
            x="23"
            y="38"
            width="18"
            height="17"
            rx="2"
            stroke="#FAF8F5"
            strokeOpacity="0.55"
            strokeWidth="1.1"
            fill="#FFFFFF"
            fillOpacity="0.18"
          />
        </>
      )}

      {shape === 'coupe' && (
        <>
          <path
            d="M11 21C11 33.5 20.4 42 32 42C43.6 42 53 33.5 53 21H11Z"
            stroke="#292524"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M13.6 25.5C15 34.2 22.8 40 32 40C41.2 40 49 34.2 50.4 25.5H13.6Z"
            fill={colorHex}
            fillOpacity="0.85"
          />
          <path d="M32 42V65" stroke="#292524" strokeWidth="1.4" />
          <path d="M21 66H43" stroke="#292524" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}

      {shape === 'martini' && (
        <>
          <path
            d="M10 19H54L32 44L10 19Z"
            stroke="#292524"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M16 24H48L32 41.5L16 24Z"
            fill={colorHex}
            fillOpacity="0.85"
          />
          <path d="M32 44V65" stroke="#292524" strokeWidth="1.4" />
          <path d="M21 66H43" stroke="#292524" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}

      {shape === 'highball' && (
        <>
          <path
            d="M19 13H45L43 65C42.9 66.1 42 67 40.9 67H23.1C22 67 21.1 66.1 21 65L19 13Z"
            stroke="#292524"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M20.2 25H43.8L42.1 63H21.9L20.2 25Z"
            fill={colorHex}
            fillOpacity="0.8"
          />
          <circle cx="28" cy="36" r="1.4" fill="#FAF8F5" fillOpacity="0.65" />
          <circle cx="35" cy="45" r="1.2" fill="#FAF8F5" fillOpacity="0.65" />
          <circle cx="29" cy="53" r="1.5" fill="#FAF8F5" fillOpacity="0.65" />
        </>
      )}

      {shape === 'flute' && (
        <>
          <path
            d="M24 12H40L38.2 38C37.9 41.5 35.2 44 32 44C28.8 44 26.1 41.5 25.8 38L24 12Z"
            stroke="#292524"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M25.2 20H38.8L37.4 37.5C37.1 40.3 34.8 42.2 32 42.2C29.2 42.2 26.9 40.3 26.6 37.5L25.2 20Z"
            fill={colorHex}
            fillOpacity="0.82"
          />
          <path d="M32 44V65" stroke="#292524" strokeWidth="1.4" />
          <path d="M22 66H42" stroke="#292524" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}

      {shape === 'copper' && (
        <>
          <path
            d="M17 24H45V60C45 63.3 42.3 66 39 66H23C19.7 66 17 63.3 17 60V24Z"
            stroke="#292524"
            strokeWidth="1.4"
            fill="#C26D3D"
            fillOpacity="0.22"
          />
          <path
            d="M45 31H50C52.2 31 54 32.8 54 35V49C54 51.2 52.2 53 50 53H45"
            stroke="#292524"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path d="M21 24L25 14" stroke="#292524" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
