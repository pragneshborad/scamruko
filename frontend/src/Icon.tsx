/** Simple filled pictures, so a button can be understood without reading it. */
const ICONS = {
  mic: "M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6.5-3.5a6.500 6.500 0 0 1-13 0h-2a8.500 8.500 0 0 0 7.500 8.440V23h2v-3.060a8.500 8.500 0 0 0 7.500-8.440Z",
  call: "M6.600 2.800 9.800 3l1.200 4.600-2.200 2a13 13 0 0 0 5.600 5.600l2-2.200 4.600 1.200.200 3.200c0 1.900-1.500 3.600-3.400 3.400C10 20 4 14 3.200 6.200 3 4.300 4.700 2.800 6.600 2.800z",
  photo: "M9 4.500 7.500 7H4a1.500 1.500 0 0 0-1.500 1.500v10A1.500 1.500 0 0 0 4 20h16a1.500 1.500 0 0 0 1.500-1.500v-10A1.500 1.500 0 0 0 20 7h-3.500L15 4.500zm3 4.500a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
  bank: "M12 2.500 22 8v2H2V8zM4 12h3v6H4zM10.500 12h3v6h-3zM17 12h3v6h-3zM2 19.500h20V22H2z",
  job: "M9 6V3.500h6V6h5.500A1.500 1.500 0 0 1 22 7.500V12H2V7.500A1.500 1.500 0 0 1 3.500 6zm2 0h2v-.5h-2zM2 14h8v2h4v-2h8v5.500a1.500 1.500 0 0 1-1.500 1.500h-17A1.500 1.500 0 0 1 2 19.500z",
  bill: "M4.500 2h15v20l-2.500-1.700L14.500 22 12 20.300 9.500 22 7 20.300 4.500 22zM8 7v2h8V7zm0 4.500v2h8v-2z",
  talk: "M3 3h12v9H8l-3.500 3v-3H3zm14 5h4v9h-1.500v3L16 17H9.500v-3H17z",
};

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} fillRule="evenodd" />
    </svg>
  );
}

/** Our sign: a road stop sign with a pause mark. */
export function Sign() {
  return (
    <svg className="sign-icon" viewBox="0 0 100 100" aria-hidden="true">
      <path className="plate" d="M29 0h42l29 29v42l-29 29H29L0 71V29z" />
      <path className="bars" d="M34 26h11v48H34zM55 26h11v48H55z" />
    </svg>
  );
}
