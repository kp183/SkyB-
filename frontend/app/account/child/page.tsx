"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { api, getCurrentStoredUser } from "@/lib/api";
import Icon from "@/components/Icon";

function computeMonthsFromBirthDate(birthDateStr: string): number {
  if (!birthDateStr) return 12;
  const dob = new Date(birthDateStr);
  if (isNaN(dob.getTime())) return 12;
  const diffDays = Math.floor((Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, Math.floor(diffDays / 30));
}

function getStageInfo(months: number) {
  if (months <= 3) return { name: "Newborn Stage", range: "0 - 3 Months", minM: 0, maxM: 3, next: "Infant Explorer (3-6 Months)" };
  if (months <= 6) return { name: "Infant Explorer", range: "3 - 6 Months", minM: 3, maxM: 6, next: "Active Crawler (6-12 Months)" };
  if (months <= 12) return { name: "Active Crawler", range: "6 - 12 Months", minM: 6, maxM: 12, next: "Toddler Explorer (12-24 Months)" };
  if (months <= 24) return { name: "Toddler Explorer", range: "12 - 24 Months", minM: 12, maxM: 24, next: "Active Preschooler (24-36 Months)" };
  if (months <= 36) return { name: "Active Preschooler", range: "24 - 36 Months", minM: 24, maxM: 36, next: "Curious Learner (3-5 Years)" };
  if (months <= 60) return { name: "Curious Learner", range: "3 - 5 Years", minM: 36, maxM: 60, next: "Big Kid (6-8 Years)" };
  return { name: "Growing Big Kid", range: "6+ Years", minM: 60, maxM: 96, next: "Junior Explorer (8+ Years)" };
}

export default function ChildProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [suggestion, setSuggestion] = useState<any>(null);
  const [tailoredProducts, setTailoredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addingNew, setAddingNew] = useState(false);

  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("2025-05-15");
  const [gender, setGender] = useState<"boys" | "girls" | "unisex">("unisex");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [clothingSize, setClothingSize] = useState("12-18M");
  const [shoeSize, setShoeSize] = useState("EU 21 (UK 4.5)");

  const loadChildData = async (activeUser: any) => {
    setLoading(true);
    try {
      if (activeUser) {
        const list = await api.getChildren();
        setChildren(list || []);
        if (list && list.length > 0) {
          const first = list[0];
          setSelectedChildId(first.id);
          setName(first.name || "");
          setBirthDate(first.birth_date || "2025-05-15");
          setHeightCm(first.current_height_cm ? String(first.current_height_cm) : "");
          setWeightKg(first.current_weight_kg ? String(first.current_weight_kg) : "");
          try {
            const sug = await api.getSizeSuggestion(first.id);
            setSuggestion(sug);
            if (sug?.recommended_size) {
              setClothingSize(sug.recommended_size);
            }
          } catch {
            // ignore
          }
        }
      }
      const prods = await api.getProductsWithMeta({ limit: 3, sort: "popular" });
      setTailoredProducts(prods.data || []);
    } catch (err: any) {
      console.error("Child profile load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const u = getCurrentStoredUser();
    setUser(u);
    loadChildData(u);
  }, []);

  const handleSelectChild = async (child: any) => {
    setAddingNew(false);
    setSelectedChildId(child.id);
    setName(child.name || "");
    setBirthDate(child.birth_date || "2025-05-15");
    setHeightCm(child.current_height_cm ? String(child.current_height_cm) : "");
    setWeightKg(child.current_weight_kg ? String(child.current_weight_kg) : "");
    setSaveMessage(null);
    setErrorMsg(null);
    try {
      const sug = await api.getSizeSuggestion(child.id);
      setSuggestion(sug);
      if (sug?.recommended_size) setClothingSize(sug.recommended_size);
    } catch {
      setSuggestion(null);
    }
  };

  const handleStartAddChild = () => {
    setAddingNew(true);
    setSelectedChildId(null);
    setName("");
    setBirthDate("2025-06-01");
    setHeightCm("");
    setWeightKg("");
    setSaveMessage(null);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = "/login?next=/account/child";
      return;
    }
    if (!birthDate) {
      setErrorMsg("Please select a birth date.");
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setSaveMessage(null);
    try {
      const payload = {
        name: name.trim() || "Little Explorer",
        birth_date: birthDate,
        height_cm: heightCm ? Number(heightCm) : undefined,
        weight_kg: weightKg ? Number(weightKg) : undefined,
      };
      let saved: any;
      if (selectedChildId && !addingNew) {
        saved = await api.updateChild(selectedChildId, payload);
      } else {
        saved = await api.createChild(payload);
        setAddingNew(false);
      }
      const list = await api.getChildren();
      setChildren(list || []);
      if (saved?.id) {
        setSelectedChildId(saved.id);
        const sug = await api.getSizeSuggestion(saved.id);
        setSuggestion(sug);
        if (sug?.recommended_size) setClothingSize(sug.recommended_size);
      }
      setSaveMessage("Profile updated successfully!");
    } catch (err: any) {
      setErrorMsg(err.message || "Could not save child profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddToCart = async (productId: number) => {
    if (!user) {
      window.location.href = "/login?next=/account/child";
      return;
    }
    try {
      await api.addToCart(productId, 1);
      window.dispatchEvent(new Event("skyb_cart_change"));
      alert("Added to cart!");
    } catch (err: any) {
      alert(err.message || "Could not add to cart");
    }
  };

  const months = suggestion?.age_in_months ?? computeMonthsFromBirthDate(birthDate);
  const stage = getStageInfo(months);
  const progressPct = Math.min(100, Math.max(8, Math.round(((months - stage.minM) / Math.max(1, stage.maxM - stage.minM)) * 100)));
  const displayName = name.trim() || "your child";

  return (
    <div className="w-full bg-background min-h-[calc(100vh-280px)] pb-16">
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm mb-4">
          <Link className="hover:text-primary transition-colors" href="/">Home</Link>
          <Icon name="chevron_right" size={14} />
          <Link className="hover:text-primary transition-colors" href="/account">My Account</Link>
          <Icon name="chevron_right" size={14} />
          <span className="text-primary font-bold">Child Profile &amp; Sizing</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-4 py-1 rounded-full mb-2 shadow-sm">
              <Icon name="child_care" size={18} className="text-primary" />
              <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider font-bold">
                Growth &amp; Fitting Assistant
              </span>
            </div>
            <h1 className="font-headline-xl text-3xl sm:text-[40px] leading-tight font-bold text-on-surface tracking-tight">
              Child Profile &amp; Milestone Sizing
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Keep sizing, developmental milestones, and age-adapted recommendations up to date.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 bg-surface-container-lowest px-4 py-2 rounded-full shadow-[0_4px_0_#c4e7ff] self-start md:self-auto">
            <Icon name="shield" size={20} className="text-primary" />
            <span className="font-label-md text-label-md text-primary font-bold">
              Safety info on every product
            </span>
          </div>
        </div>

        {children.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {children.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectChild(c)}
                className={`px-4 py-1.5 rounded-full font-label-md text-xs font-bold transition-all cursor-pointer ${
                  selectedChildId === c.id && !addingNew
                    ? "bg-[#00668a] text-white shadow-[0_3px_0_#004965]"
                    : "bg-surface-container-lowest text-on-surface border border-surface-container hover:bg-surface-container-low"
                }`}
              >
                {c.name || `Child #${c.id}`}
              </button>
            ))}
          </div>
        )}

        <div className="mb-8 p-6 rounded-2xl bg-[#fff9e6] shadow-[0_8px_0_#ffdf9f] flex flex-col sm:flex-row items-start sm:items-center gap-4 transition-transform hover:-translate-y-0.5">
          <div className="w-14 h-14 rounded-full bg-tertiary-fixed flex items-center justify-center text-tertiary flex-shrink-0 shadow-[0_3px_0_#795900]">
            <Icon name="straighten" size={28} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-label-sm text-label-sm uppercase bg-tertiary-container text-on-tertiary-container px-2 py-0.5 rounded font-bold">
                Size Progression
              </span>
              <span className="font-label-md text-label-md text-tertiary font-bold">
                {suggestion?.upgrade_flag ? "Growth spurt detected" : "Recommended Fit"}
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface mt-1 leading-snug">
              {suggestion?.message ||
                `Based on ${displayName}'s age (${months} months), recommended clothing size is ${suggestion?.recommended_size || clothingSize}. Approximate, based on standard growth charts.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => document.getElementById("form-clothing-size")?.scrollIntoView({ behavior: "smooth" })}
            className="px-5 py-2.5 rounded-full bg-[#e1a800] text-white font-label-md text-label-md font-bold shadow-[0_5px_0_#795900] active:translate-y-[2px] active:shadow-[0_3px_0_#795900] whitespace-nowrap self-stretch sm:self-auto flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>Review Sizing</span>
            <Icon name="arrow_forward" size={18} />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center font-label-md text-primary font-bold animate-pulse">
            Loading child profile...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_0_#c4e7ff] relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 mb-6 border-b border-surface-container">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed font-headline-md text-xl font-bold">
                      {(name.trim()[0] || "C").toUpperCase()}
                    </div>
                    <div>
                      <h2 className="font-headline-md text-xl font-bold text-on-surface">
                        {addingNew ? "Add New Child Profile" : "Child Information"}
                      </h2>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Update stats for approximate milestone calculations
                      </p>
                    </div>
                  </div>
                  <span className="font-label-sm text-label-sm bg-primary-fixed text-on-primary-fixed-variant px-3 py-1 rounded-full font-bold">
                    {user ? "Active Profile" : "Guest Preview"}
                  </span>
                </div>

                {errorMsg && (
                  <div className="mb-4 rounded-xl bg-error-container p-3 text-on-error-container text-sm font-bold">
                    {errorMsg}
                  </div>
                )}

                <form className="space-y-4" id="child-profile-form" onSubmit={handleSave}>
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface mb-1 font-bold">
                      Child&apos;s Name
                    </label>
                    <div className="relative">
                      <input
                        className="w-full bg-surface-container-low px-4 py-2.5 rounded-2xl text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all"
                        type="text"
                        placeholder="Enter child's first name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                      <span className="absolute right-3 top-2.5 text-on-surface-variant">
                        <Icon name="badge" size={20} />
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-label-md text-label-md text-on-surface mb-1 font-bold">
                        Birth Date
                      </label>
                      <input
                        className="w-full bg-surface-container-low px-4 py-2.5 rounded-2xl text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all"
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                      />
                      <p className="font-label-sm text-label-sm text-primary mt-1 font-bold">
                        Calculated Age: {months} Months
                      </p>
                    </div>

                    <div>
                      <label className="block font-label-md text-label-md text-on-surface mb-1 font-bold">
                        Gender <span className="text-on-surface-variant font-normal">(optional)</span>
                      </label>
                      <div className="flex items-center gap-2">
                        {[
                          { id: "boys", label: "Boy", icon: "face" },
                          { id: "girls", label: "Girl", icon: "face_3" },
                          { id: "unisex", label: "Skip", icon: "child_care" },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setGender(opt.id as any)}
                            className={`flex-1 flex items-center justify-center gap-1 py-2 px-2 rounded-2xl font-label-md text-xs font-bold cursor-pointer transition-all ${
                              gender === opt.id
                                ? "bg-[#00668a] text-white shadow-[0_2px_0_#004965]"
                                : "bg-surface-container-low text-on-surface hover:bg-surface-container"
                            }`}
                          >
                            <Icon name={opt.icon} size={16} />
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-label-md text-label-md text-on-surface font-bold">
                          Current Height
                        </label>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">optional</span>
                      </div>
                      <div className="relative">
                        <input
                          className="w-full bg-surface-container-low px-4 py-2.5 rounded-2xl text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all pr-12"
                          type="number"
                          placeholder="e.g. 82"
                          value={heightCm}
                          onChange={(e) => setHeightCm(e.target.value)}
                        />
                        <span className="absolute right-3 top-2.5 font-label-md text-label-md text-on-surface-variant">
                          cm
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-label-md text-label-md text-on-surface font-bold">
                          Current Weight
                        </label>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">optional</span>
                      </div>
                      <div className="relative">
                        <input
                          className="w-full bg-surface-container-low px-4 py-2.5 rounded-2xl text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all pr-12"
                          type="number"
                          step="0.1"
                          placeholder="e.g. 11.2"
                          value={weightKg}
                          onChange={(e) => setWeightKg(e.target.value)}
                        />
                        <span className="absolute right-3 top-2.5 font-label-md text-label-md text-on-surface-variant">
                          kg
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-1" id="form-clothing-size">
                    <label className="block font-label-md text-label-md text-on-surface mb-1 font-bold">
                      Recommended Clothing Size
                    </label>
                    <select
                      value={clothingSize}
                      onChange={(e) => setClothingSize(e.target.value)}
                      className="w-full bg-surface-container-low px-4 py-2.5 rounded-2xl text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none cursor-pointer"
                    >
                      <option value="0-3M">0-3M</option>
                      <option value="3-6M">3-6M</option>
                      <option value="6-12M">6-12M</option>
                      <option value="12-18M">12-18M</option>
                      <option value="1-2Y">1-2Y (12-24 Months)</option>
                      <option value="2-3Y">2-3Y</option>
                      <option value="3-5Y">3-5Y</option>
                      <option value="6-8Y">6-8Y</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-label-md text-label-md text-on-surface mb-1 font-bold">
                      Current Shoe Size
                    </label>
                    <select
                      value={shoeSize}
                      onChange={(e) => setShoeSize(e.target.value)}
                      className="w-full bg-surface-container-low px-4 py-2.5 rounded-2xl text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none cursor-pointer"
                    >
                      <option>EU 19 (UK 3.5)</option>
                      <option>EU 20 (UK 4.0)</option>
                      <option>EU 21 (UK 4.5)</option>
                      <option>EU 22 (UK 5.0)</option>
                      <option>EU 23 (UK 6.0)</option>
                    </select>
                  </div>

                  <div className="pt-4 flex flex-col sm:flex-row items-center gap-4">
                    <button
                      type="submit"
                      disabled={saving}
                      id="save-profile-btn"
                      className="w-full sm:w-auto px-8 py-3 rounded-full bg-[#00668a] text-white font-label-lg text-label-lg font-bold shadow-[0_4px_0_#004965] active:translate-y-[2px] active:shadow-[0_2px_0_#004965] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Icon name="save" size={20} />
                      <span>{saving ? "Saving..." : addingNew ? "Create Child Profile" : "Save Profile Changes"}</span>
                    </button>
                    {saveMessage && (
                      <span className="font-label-md text-label-md text-primary font-bold" id="save-status">
                        {saveMessage}
                      </span>
                    )}
                  </div>
                </form>

                {!user && (
                  <div className="mt-6 p-4 rounded-2xl bg-surface-container-low flex items-start gap-3">
                    <Icon name="sync_saved_locally" size={20} className="text-primary flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-body-sm text-body-sm text-on-surface">
                        <strong>Guest sync prompt:</strong> Log in to save and sync profiles across multiple devices.
                      </p>
                      <Link
                        className="font-label-sm text-label-sm text-primary hover:underline font-bold inline-block mt-1"
                        href="/login?next=/account/child"
                      >
                        Log in to link measurements →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_0_#ffdadc] flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-secondary-fixed flex items-center justify-center text-secondary shrink-0">
                    <Icon name="family_restroom" size={24} />
                  </div>
                  <div>
                    <h3 className="font-headline-sm text-lg font-bold text-on-surface">Have another child?</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Add multiple siblings to get personalized fit alerts for each.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStartAddChild}
                  className="px-5 py-2.5 rounded-full bg-[#fe7488] text-white font-label-md text-label-md font-bold shadow-[0_5px_0_#730425] active:translate-y-[2px] active:shadow-[0_3px_0_#730425] whitespace-nowrap cursor-pointer"
                >
                  + Add Child
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_0_#ffdadc]">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Icon name="footprint" size={24} className="text-secondary" />
                    <h2 className="font-headline-sm text-lg font-bold text-on-surface">Growth Stage Journey</h2>
                  </div>
                  <span className="font-label-sm text-label-sm bg-secondary-fixed text-on-secondary-fixed px-3 py-0.5 rounded-full font-bold">
                    Standard Chart
                  </span>
                </div>

                <div className="bg-surface-container-low p-4 rounded-2xl mb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                        Current Stage
                      </span>
                      <p className="font-headline-md text-xl text-primary font-bold">{stage.name}</p>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">{stage.range}</span>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold text-lg">
                      {months}m
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant mb-1">
                      <span>{stage.minM}m</span>
                      <span className="text-primary font-bold">{months}m (Active)</span>
                      <span>{stage.maxM}m</span>
                    </div>
                    <div className="w-full h-3 bg-surface-container-high rounded-full overflow-hidden p-0.5">
                      <div
                        className="h-full bg-[#fe7488] rounded-full transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface-container-high mb-4">
                  <Icon name="fast_forward" size={22} className="text-primary" />
                  <div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      Next Developmental Transition
                    </span>
                    <p className="font-label-md text-label-md text-on-surface font-bold">{stage.next}</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#eff4ff] flex items-start gap-2">
                  <Icon name="info" size={18} className="text-primary flex-shrink-0 mt-0.5" />
                  <p className="font-label-sm text-label-sm text-on-surface-variant leading-tight">
                    All sizing and growth stage recommendations are approximate, based on standard growth charts.
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_0_#c4e7ff]">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold">
                      Curated Picks
                    </span>
                    <h2 className="font-headline-sm text-lg font-bold text-on-surface">
                      Tailored for {displayName} ({months} Months)
                    </h2>
                  </div>
                  <Icon name="toys" size={24} className="text-primary" />
                </div>

                <div className="space-y-3">
                  {tailoredProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="p-3 rounded-2xl bg-surface-container-low flex flex-col sm:flex-row items-center gap-3 transition-transform hover:-translate-y-0.5"
                    >
                      <Link
                        href={`/product/${prod.id}`}
                        className="w-20 h-20 rounded-xl bg-surface-container-lowest flex-shrink-0 flex items-center justify-center relative overflow-hidden"
                      >
                        {prod.image_url ? (
                          <Image
                            src={prod.image_url}
                            alt={prod.name}
                            width={80}
                            height={80}
                            className="object-cover w-full h-full"
                          />
                        ) : (
                          <Icon name="toys" size={28} className="text-primary" />
                        )}
                        {prod.age_group && (
                          <span className="absolute bottom-1 right-1 bg-surface-container-lowest text-primary font-label-sm text-[10px] px-1 rounded font-bold shadow-sm">
                            {prod.age_group}
                          </span>
                        )}
                      </Link>
                      <div className="flex-1 text-center sm:text-left min-w-0">
                        <div className="inline-flex items-center gap-1 font-label-sm text-[10px] text-primary bg-primary-fixed px-2 py-0.5 rounded-full mb-1 font-bold">
                          <Icon name="shield" size={12} />
                          <span>Safety info on every product</span>
                        </div>
                        <Link href={`/product/${prod.id}`}>
                          <h4 className="font-label-md text-label-md text-on-surface font-bold leading-tight truncate hover:text-primary">
                            {prod.name}
                          </h4>
                        </Link>
                        <div className="mt-2 flex items-center justify-between sm:justify-start gap-3">
                          <span className="font-headline-sm text-base text-on-surface font-bold">
                            ₹{Number(prod.price).toLocaleString("en-IN")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQuickAddToCart(prod.id)}
                            className="px-4 py-1.5 rounded-full bg-[#fe7488] text-white font-label-sm text-xs font-bold shadow-[0_3px_0_#730425] active:translate-y-[1px] flex items-center gap-1 cursor-pointer"
                          >
                            <Icon name="add_shopping_cart" size={14} />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
