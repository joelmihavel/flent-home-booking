"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  IconArrowLeft as ArrowLeft,
  IconCalendar as Calendar,
  IconClock as Clock,
  IconMapPin as MapPin,
  IconUser as User,
  IconCheck as Check,
  IconBuildingBank as Bank,
  IconCreditCard as CreditCard,
  IconDeviceMobile as Mobile,
  IconDownload as Download,
} from "@tabler/icons-react";
import { QRCodeSVG } from "qrcode.react";
import { Property, Location, Room, Occupant } from "@/lib/webflow";
import { Button } from "@/components/ui/Button";
import { PropertyCard } from "@/components/ui/PropertyCard";

// ── Types ──

type Step =
  | "select-slot"
  | "confirm-visit"
  | "visit-booked"
  | "token-payment"
  | "payment-success"
  | "similar-homes";

interface BookTourFlowProps {
  property: Property;
  locationName?: string;
  rooms: Room[];
  similarProperties: Property[];
  locations: Location[];
  allRooms: Room[];
  occupants: Occupant[];
  slug: string;
}

// ── Helpers ──

const AVAILABLE_DATES = (() => {
  const dates: Date[] = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push(d);
  }
  return dates;
})();

const MORNING_SLOTS = ["10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"];
const AFTERNOON_SLOTS = ["1:00 PM", "2:30 PM", "3:00 PM", "4:00 PM"];
const AGENTS = ["Rahul", "Sneha", "Vikram"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatFullDate(d: Date) {
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

// ── Shared Layout ──

function PageHeader({
  title,
  onBack,
}: {
  title: string;
  onBack?: () => void;
}) {
  return (
    <div className="sticky top-0 z-30 bg-bg-white/95 backdrop-blur-sm border-b border-gray-100">
      <div className="max-w-2xl mx-auto flex items-center gap-3 px-4 sm:px-6 py-3.5 sm:py-4">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-xl hover:bg-gray-100 active:bg-gray-200 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft size={22} className="text-text-main" />
          </button>
        )}
        <h1 className="font-zin text-lg sm:text-xl text-text-main flex-1">
          {title}
        </h1>
      </div>
    </div>
  );
}

function FixedFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed bottom-0 inset-x-0 bg-bg-white/95 backdrop-blur-sm border-t border-gray-100 z-20">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}

function ContentWrapper({
  children,
  footerButtons,
}: {
  children: React.ReactNode;
  /** Number of buttons in the footer — used to calculate bottom padding */
  footerButtons?: number;
}) {
  // Each button ~56px + 12px gap + 16px padding top/bottom
  const count = footerButtons || 1;
  const padClass =
    count >= 3
      ? "pb-[240px] sm:pb-[220px]"
      : count === 2
        ? "pb-[180px] sm:pb-[160px]"
        : "pb-[120px] sm:pb-[100px]";

  return (
    <div className={`max-w-2xl mx-auto px-4 sm:px-6 py-5 sm:py-8 ${padClass}`}>
      {children}
    </div>
  );
}

// ── Step 1: Select Slot ──

function SelectSlotStep({
  property,
  locationName,
  selectedDate,
  setSelectedDate,
  selectedSlot,
  setSelectedSlot,
  onConfirm,
  onBack,
}: {
  property: Property;
  locationName?: string;
  selectedDate: Date;
  setSelectedDate: (d: Date) => void;
  selectedSlot: string | null;
  setSelectedSlot: (s: string) => void;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const propertyName = property.fieldData.name.split(",")[0];
  const bhk = property.fieldData["property-bedrooms"];
  const addressSuffix = property.fieldData.name.includes(",")
    ? property.fieldData.name.split(",").slice(1).join(",").trim()
    : locationName || "";

  return (
    <>
      <PageHeader title="Schedule Visit" onBack={onBack} />
      <ContentWrapper footerButtons={1}>
        {/* Property Info */}
        <div className="bg-pastel-green/30 rounded-2xl p-4 sm:p-5 mb-6 sm:mb-8">
          <h3 className="font-zin text-base sm:text-lg text-text-main">{propertyName}</h3>
          <p className="text-xs sm:text-sm text-text-main/60 font-body mt-0.5">
            {bhk} BHK &middot; {property.fieldData["carpet-area"]} Sq. Ft
            {addressSuffix ? ` · ${addressSuffix}` : ""}
          </p>
        </div>

        {/* Date Picker */}
        <div className="mb-6 sm:mb-8">
          <p className="text-[11px] sm:text-xs font-semibold text-text-main/50 font-body uppercase tracking-wider mb-3">
            Select a Date
          </p>
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
            {AVAILABLE_DATES.map((date) => {
              const isSelected = date.toDateString() === selectedDate.toDateString();
              const isToday = date.toDateString() === new Date().toDateString();
              return (
                <button
                  key={date.toISOString()}
                  onClick={() => setSelectedDate(date)}
                  className={`flex flex-col items-center min-w-[58px] sm:min-w-[68px] py-2.5 sm:py-3 px-2.5 sm:px-3 rounded-2xl border-2 transition-all duration-200 shrink-0 ${
                    isSelected
                      ? "bg-forest-green text-white border-forest-green shadow-md"
                      : "bg-white text-text-main border-gray-200 hover:border-forest-green/40"
                  }`}
                >
                  <span className={`text-[10px] font-body uppercase tracking-wide ${isSelected ? "text-white/70" : "text-text-main/50"}`}>
                    {isToday ? "Today" : DAY_NAMES[date.getDay()]}
                  </span>
                  <span className="text-xl sm:text-2xl font-zin leading-tight mt-1">
                    {date.getDate()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Available Slots Header */}
        <p className="text-[11px] sm:text-xs font-semibold text-text-main/50 font-body uppercase tracking-wider mb-4">
          Available Slots &mdash;{" "}
          {DAY_NAMES[selectedDate.getDay()]},{" "}
          {MONTH_NAMES[selectedDate.getMonth()].slice(0, 3)}{" "}
          {selectedDate.getDate()}
        </p>

        {/* Morning */}
        <p className="text-[11px] sm:text-xs text-text-main/40 font-body mb-2 font-medium">Morning</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5 sm:mb-6">
          {MORNING_SLOTS.map((slot) => (
            <button
              key={slot}
              onClick={() => setSelectedSlot(slot)}
              className={`px-3 sm:px-5 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-body font-medium border-2 transition-all duration-200 text-center ${
                selectedSlot === slot
                  ? "bg-forest-green text-white border-forest-green shadow-md"
                  : "bg-white text-text-main border-gray-200 hover:border-forest-green/40"
              }`}
            >
              {slot}
            </button>
          ))}
        </div>

        {/* Afternoon */}
        <p className="text-[11px] sm:text-xs text-text-main/40 font-body mb-2 font-medium">Afternoon</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5 sm:mb-6">
          {AFTERNOON_SLOTS.map((slot) => (
            <button
              key={slot}
              onClick={() => setSelectedSlot(slot)}
              className={`px-3 sm:px-5 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-body font-medium border-2 transition-all duration-200 text-center ${
                selectedSlot === slot
                  ? "bg-forest-green text-white border-forest-green shadow-md"
                  : "bg-white text-text-main border-gray-200 hover:border-forest-green/40"
              }`}
            >
              {slot}
            </button>
          ))}
        </div>

        <p className="text-[11px] sm:text-xs text-forest-green font-body flex items-center gap-1.5">
          <Check size={14} className="shrink-0" />
          You&apos;ll receive a WhatsApp reminder 1 hour before your visit
        </p>
      </ContentWrapper>

      <FixedFooter>
        <Button
          size="lg"
          className={`w-full rounded-2xl ${!selectedSlot ? "opacity-40 pointer-events-none" : ""}`}
          pastelColor="green"
          disabled={!selectedSlot}
          onClick={onConfirm}
        >
          Confirm Slot
        </Button>
      </FixedFooter>
    </>
  );
}

// ── Step 2: Confirm Visit ──

function ConfirmVisitStep({
  property,
  locationName,
  selectedDate,
  selectedSlot,
  agent,
  onConfirm,
  onBack,
}: {
  property: Property;
  locationName?: string;
  selectedDate: Date;
  selectedSlot: string;
  agent: string;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const propertyName = property.fieldData.name.split(",")[0];
  const bhk = property.fieldData["property-bedrooms"];
  const addressSuffix = property.fieldData.name.includes(",")
    ? property.fieldData.name.split(",").slice(1).join(",").trim()
    : locationName || "Bengaluru";

  const details = [
    { icon: Calendar, label: "Date", value: formatFullDate(selectedDate) },
    { icon: Clock, label: "Time", value: selectedSlot },
    { icon: User, label: "Will meet you at the property", value: `${agent} (Sales Team)` },
    { icon: MapPin, label: "Bengaluru, Karnataka", value: addressSuffix },
  ];

  return (
    <>
      <PageHeader title="Confirm Visit" onBack={onBack} />
      <ContentWrapper footerButtons={1}>
        <p className="text-[11px] sm:text-xs font-semibold text-text-main/50 font-body uppercase tracking-wider mb-4 sm:mb-5">
          Visit Details
        </p>

        {/* Property Card */}
        <div className="bg-pastel-green/30 rounded-2xl p-4 sm:p-5 mb-6 sm:mb-8">
          <h3 className="font-zin text-base sm:text-lg text-text-main">{propertyName}</h3>
          <p className="text-xs sm:text-sm text-text-main/60 font-body mt-0.5">
            {bhk} BHK &middot; {property.fieldData["carpet-area"]} Sq. Ft
          </p>
        </div>

        {/* Details List */}
        <div className="space-y-4 sm:space-y-5">
          {details.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3 sm:gap-4">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-forest-green/10 flex items-center justify-center shrink-0">
                <Icon size={16} className="text-forest-green sm:w-[18px] sm:h-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-body font-semibold text-text-main break-words">
                  {value}
                </p>
                <p className="text-[11px] sm:text-xs text-text-main/40 font-body mt-0.5">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </ContentWrapper>

      <FixedFooter>
        <Button size="lg" className="w-full rounded-2xl" onClick={onConfirm}>
          Confirm Booking
        </Button>
      </FixedFooter>
    </>
  );
}

// ── Step 3: Visit Booked ──

function VisitBookedStep({
  property,
  selectedDate,
  selectedSlot,
  agent,
  onPayToken,
  onViewSimilar,
  slug,
}: {
  property: Property;
  selectedDate: Date;
  selectedSlot: string;
  agent: string;
  onPayToken: () => void;
  onViewSimilar: () => void;
  slug: string;
}) {
  const propertyName = property.fieldData.name.split(",")[0];
  const goBack = () => window.history.back();

  return (
    <>
      <PageHeader title="Visit Booked" onBack={goBack} />
      <ContentWrapper footerButtons={3}>
        {/* Success Header */}
        <div className="flex flex-col items-center mb-6 sm:mb-8 mt-2">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-forest-green/10 flex items-center justify-center mb-3 sm:mb-4"
          >
            <Calendar size={28} className="text-forest-green sm:w-8 sm:h-8" />
          </motion.div>
          <h2 className="font-zin text-xl sm:text-2xl text-text-main">Visit Booked!</h2>
          <p className="text-xs sm:text-sm text-text-main/50 font-body mt-2 text-center leading-relaxed max-w-xs">
            We&apos;ve confirmed your property visit. A reminder will be sent via WhatsApp.
          </p>
        </div>

        {/* Summary Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-3">
          {[
            ["Property", propertyName],
            ["Date", formatFullDate(selectedDate)],
            ["Time", selectedSlot],
            ["Contact", agent],
          ].map(([label, value], i, arr) => (
            <React.Fragment key={label}>
              <div className="flex justify-between items-start gap-4">
                <span className="text-[11px] sm:text-xs text-text-main/40 font-body shrink-0">{label}</span>
                <span className="text-xs sm:text-sm font-body font-medium text-text-main text-right break-words min-w-0">
                  {value}
                </span>
              </div>
              {i < arr.length - 1 && <div className="h-px bg-gray-100" />}
            </React.Fragment>
          ))}
        </div>
      </ContentWrapper>

      <FixedFooter>
        <div className="space-y-2.5">
          <Button
            size="lg"
            className="w-full rounded-2xl"
            pastelColor="green"
            onClick={onPayToken}
          >
            Reserve with Token Payment
          </Button>
          <Button
            size="md"
            variant="outline"
            className="w-full rounded-full"
            onClick={onViewSimilar}
          >
            View Similar Homes
          </Button>
          <Link href={`/homes/${slug}`} className="block">
            <Button size="md" variant="ghost" className="w-full rounded-full">
              Back to Property
            </Button>
          </Link>
        </div>
      </FixedFooter>
    </>
  );
}

// ── Step 4: Token Payment ──

function TokenPaymentStep({
  property,
  onPay,
  onBack,
}: {
  property: Property;
  onPay: (method: string) => void;
  onBack: () => void;
}) {
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const propertyName = property.fieldData.name.split(",")[0];
  const bhk = property.fieldData["property-bedrooms"];
  const tokenAmount = 15000;

  const paymentMethods = [
    { id: "upi", label: "UPI / GPay", icon: <Mobile size={20} /> },
    { id: "card", label: "Credit / Debit Card", icon: <CreditCard size={20} /> },
    { id: "netbanking", label: "Net Banking", icon: <Bank size={20} /> },
  ];

  return (
    <>
      <PageHeader title="Token Payment" onBack={onBack} />
      <ContentWrapper footerButtons={1}>
        {/* Header */}
        <div className="flex flex-col items-center mb-6 sm:mb-8 mt-2">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-forest-green flex items-center justify-center mb-3">
            <span className="font-zin text-white text-lg sm:text-xl">F</span>
          </div>
          <p className="text-xs sm:text-sm text-text-main/50 font-body">Reserve your room at</p>
          <h3 className="font-zin text-lg sm:text-xl text-text-main">{propertyName}</h3>
          <p className="text-[11px] sm:text-xs text-text-main/40 font-body">{bhk} BHK</p>
        </div>

        {/* Token Amount */}
        <div className="text-center mb-6 sm:mb-8">
          <p className="text-[11px] sm:text-xs text-text-main/40 font-body uppercase tracking-wider mb-1">
            Token Amount
          </p>
          <p className="font-zin text-4xl sm:text-5xl text-text-main">
            &#8377;{tokenAmount.toLocaleString("en-IN")}
          </p>
        </div>

        {/* Benefits */}
        <div className="bg-pastel-green/30 rounded-2xl p-4 sm:p-5 mb-6 sm:mb-8">
          <ul className="space-y-2.5 sm:space-y-3">
            {[
              "Locks your room for 48 hours",
              "Adjusted against your deposit",
              "Fully refundable before move-in",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 sm:gap-3 text-xs sm:text-sm font-body text-text-main"
              >
                <div className="w-5 h-5 rounded-full bg-forest-green/15 flex items-center justify-center shrink-0">
                  <Check size={12} className="text-forest-green" />
                </div>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Payment Methods */}
        <p className="text-[11px] sm:text-xs font-semibold text-text-main/50 font-body uppercase tracking-wider mb-3">
          Select Payment Method
        </p>
        <div className="space-y-2.5 sm:space-y-3">
          {paymentMethods.map((method) => (
            <button
              key={method.id}
              onClick={() => setSelectedMethod(method.id)}
              className={`w-full flex items-center gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl border-2 transition-all duration-200 ${
                selectedMethod === method.id
                  ? "border-forest-green bg-forest-green/5"
                  : "border-gray-200 bg-white hover:border-forest-green/30"
              }`}
            >
              <div
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                  selectedMethod === method.id
                    ? "bg-forest-green text-white"
                    : "bg-gray-100 text-text-main/50"
                }`}
              >
                {method.icon}
              </div>
              <span className="text-xs sm:text-sm font-body font-medium text-text-main flex-1 text-left">
                {method.label}
              </span>
              <div
                className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                  selectedMethod === method.id
                    ? "border-forest-green bg-forest-green"
                    : "border-gray-300"
                }`}
              >
                {selectedMethod === method.id && (
                  <Check size={12} className="text-white sm:w-3.5 sm:h-3.5" />
                )}
              </div>
            </button>
          ))}
        </div>
      </ContentWrapper>

      <FixedFooter>
        <Button
          size="lg"
          className={`w-full rounded-2xl ${!selectedMethod ? "opacity-40 pointer-events-none" : ""}`}
          disabled={!selectedMethod}
          onClick={() => selectedMethod && onPay(selectedMethod)}
        >
          Pay &#8377;{tokenAmount.toLocaleString("en-IN")}
        </Button>
      </FixedFooter>
    </>
  );
}

// ── Step 5: Payment Success ──

function PaymentSuccessStep({
  property,
  paymentMethod,
  slug,
}: {
  property: Property;
  paymentMethod: string;
  slug: string;
}) {
  const propertyName = property.fieldData.name.split(",")[0];
  const bhk = property.fieldData["property-bedrooms"];
  const tokenAmount = 15000;
  const txnId = useMemo(() => `TXN${Date.now().toString().slice(-10)}`, []);
  const dateStr = useMemo(() => {
    const now = new Date();
    return `${now.getDate()} ${MONTH_NAMES[now.getMonth()].slice(0, 3)} ${now.getFullYear()}, ${now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}`;
  }, []);

  const methodLabels: Record<string, string> = {
    upi: "UPI",
    card: "Credit/Debit Card",
    netbanking: "Net Banking",
  };

  return (
    <>
      <PageHeader
        title="Room Reserved"
        onBack={() => window.location.href = `/homes/${slug}`}
      />
      <ContentWrapper footerButtons={2}>
        {/* Success Animation */}
        <div className="flex flex-col items-center mb-6 sm:mb-8 mt-2">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-forest-green flex items-center justify-center mb-3 sm:mb-4"
          >
            <Check size={28} className="text-white sm:w-8 sm:h-8" strokeWidth={3} />
          </motion.div>
          <h2 className="font-zin text-xl sm:text-2xl text-text-main">Room Reserved!</h2>
          <p className="text-xs sm:text-sm text-text-main/50 font-body mt-2 text-center leading-relaxed max-w-xs">
            Your token payment was successful.
            {propertyName} is now locked in for you.
          </p>
        </div>

        {/* Receipt Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 mb-6 sm:mb-8">
          <p className="text-[11px] sm:text-xs font-semibold text-text-main/50 font-body uppercase tracking-wider mb-3 sm:mb-4">
            Payment Receipt
          </p>
          <div className="space-y-3">
            {[
              ["Amount", `₹${tokenAmount.toLocaleString("en-IN")}`],
              ["Method", methodLabels[paymentMethod] || paymentMethod],
              ["Transaction ID", txnId],
              ["Date", dateStr],
              ["Property", `${propertyName} · ${bhk} BHK`],
            ].map(([label, value], i, arr) => (
              <React.Fragment key={label}>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[11px] sm:text-xs text-text-main/40 font-body shrink-0">{label}</span>
                  <span className="text-xs sm:text-sm font-body font-medium text-text-main text-right break-words min-w-0">
                    {value}
                  </span>
                </div>
                {i < arr.length - 1 && <div className="h-px bg-gray-100" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* QR Code */}
        <div className="bg-pastel-green/20 rounded-2xl p-5 sm:p-6 flex flex-col items-center">
          <p className="text-sm sm:text-base font-body font-semibold text-text-main mb-1">
            Download the Flent App
          </p>
          <p className="text-[11px] sm:text-xs text-text-main/50 font-body mb-4 sm:mb-5 text-center">
            Scan this QR code to continue your onboarding
          </p>
          <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm">
            <QRCodeSVG
              value="https://youtu.be/dQw4w9WgXcQ?si=OAInOroMxdtIVbGh"
              size={150}
              level="M"
              bgColor="#ffffff"
              fgColor="#15102E"
              className="w-[120px] h-[120px] sm:w-[150px] sm:h-[150px] md:w-[180px] md:h-[180px]"
            />
          </div>
        </div>
      </ContentWrapper>

      <FixedFooter>
        <div className="space-y-2.5">
          <a
            href="https://youtu.be/dQw4w9WgXcQ?si=OAInOroMxdtIVbGh"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Button size="lg" className="w-full rounded-2xl" pastelColor="green">
              Download App
            </Button>
          </a>
          <Link href={`/homes/${slug}`} className="block">
            <Button
              size="md"
              variant="outline"
              className="w-full rounded-full"
              leftIcon={<Download size={16} />}
            >
              Download Receipt
            </Button>
          </Link>
        </div>
      </FixedFooter>
    </>
  );
}

// ── Similar Homes Step ──

function SimilarHomesStep({
  property,
  similarProperties,
  locations,
  allRooms,
  occupants,
  slug,
  onBack,
}: {
  property: Property;
  similarProperties: Property[];
  locations: Location[];
  allRooms: Room[];
  occupants: Occupant[];
  slug: string;
  onBack: () => void;
}) {
  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l.fieldData.name])),
    [locations]
  );

  const propertyName = property.fieldData.name.split(",")[0];
  const locationName = property.fieldData.location
    ? locationMap.get(property.fieldData.location)
    : undefined;

  return (
    <>
      <PageHeader title={`Homes in ${locationName || "this area"}`} onBack={onBack} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        {similarProperties.length > 0 ? (
          <>
            <p className="text-xs sm:text-sm text-text-main/50 font-body mb-4 sm:mb-6">
              {similarProperties.length} similar home{similarProperties.length > 1 ? "s" : ""} in {locationName || "this area"}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {similarProperties.map((p) => {
                const locName = p.fieldData.location
                  ? locationMap.get(p.fieldData.location)
                  : undefined;
                return (
                  <Link
                    key={p.id}
                    href={`/homes/${p.fieldData.slug}`}
                    className="block"
                  >
                    <PropertyCard
                      property={p}
                      locationName={locName}
                      rooms={allRooms}
                      occupants={occupants}
                    />
                  </Link>
                );
              })}
            </div>
          </>
        ) : (
          <div className="text-center py-12 sm:py-16">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-pastel-orange/30 flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <MapPin size={28} className="text-text-main/40 sm:w-8 sm:h-8" />
            </div>
            <h3 className="font-zin text-lg sm:text-xl text-text-main mb-2">No similar homes yet</h3>
            <p className="text-xs sm:text-sm text-text-main/50 font-body mb-5 sm:mb-6">
              We&apos;re adding more homes in this area soon.
            </p>
            <Link href="/homes">
              <Button size="lg" pastelColor="green" className="rounded-2xl">
                Browse All Homes
              </Button>
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

// ── Main Flow ──

export function BookTourFlow({
  property,
  locationName,
  rooms,
  similarProperties,
  locations,
  allRooms,
  occupants,
  slug,
}: BookTourFlowProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("select-slot");
  const [selectedDate, setSelectedDate] = useState(AVAILABLE_DATES[1]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const agent = useMemo(
    () => AGENTS[Math.floor(Math.random() * AGENTS.length)],
    []
  );

  const goBackToProperty = () => router.push(`/homes/${slug}`);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={step}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        className="min-h-screen"
      >
        {step === "select-slot" && (
          <SelectSlotStep
            property={property}
            locationName={locationName}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            selectedSlot={selectedSlot}
            setSelectedSlot={setSelectedSlot}
            onConfirm={() => setStep("confirm-visit")}
            onBack={goBackToProperty}
          />
        )}
        {step === "confirm-visit" && selectedSlot && (
          <ConfirmVisitStep
            property={property}
            locationName={locationName}
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            agent={agent}
            onConfirm={() => setStep("visit-booked")}
            onBack={() => setStep("select-slot")}
          />
        )}
        {step === "visit-booked" && selectedSlot && (
          <VisitBookedStep
            property={property}
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            agent={agent}
            onPayToken={() => setStep("token-payment")}
            onViewSimilar={() => setStep("similar-homes")}
            slug={slug}
          />
        )}
        {step === "token-payment" && (
          <TokenPaymentStep
            property={property}
            onPay={(method) => {
              setPaymentMethod(method);
              setStep("payment-success");
            }}
            onBack={() => setStep("visit-booked")}
          />
        )}
        {step === "payment-success" && (
          <PaymentSuccessStep
            property={property}
            paymentMethod={paymentMethod}
            slug={slug}
          />
        )}
        {step === "similar-homes" && (
          <SimilarHomesStep
            property={property}
            similarProperties={similarProperties}
            locations={locations}
            allRooms={allRooms}
            occupants={occupants}
            slug={slug}
            onBack={() => setStep("visit-booked")}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
