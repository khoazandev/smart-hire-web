"use client";

import { SAMPLE_CV_DATA } from "@/features/cv/data/mock-data";
import {
Award,
Certification,
CVData,
CVDesignTokens,
CVSection,
DEFAULT_CV_DATA,
DEFAULT_DESIGN_TOKENS,
Education,
Experience,
Language,
Project,
Skill
} from "@/features/cv/types/types";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

/* ─────────────────────────────────────────────────────────── */
/*  Types                                                      */
/* ─────────────────────────────────────────────────────────── */

export type BuilderView = "gallery" | "editor";
export type SidebarTab = "design" | "sections" | "layout" | "templates" | "ai" | "library";
export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

type SectionItemMap = {
    experience: Experience;
    education: Education;
    skills: Skill;
    projects: Project;
    languages: Language;
    certifications: Certification;
    awards: Award;
};
type ArraySection = keyof SectionItemMap;

/* ─────────────────────────────────────────────────────────── */
/*  Store shape                                                */
/* ─────────────────────────────────────────────────────────── */

export interface CVBuilderState {
    /* ── View ── */
    currentView: BuilderView;
    selectedTemplateId: string | null;
    activeSidebarTab: SidebarTab;
    showSidebar: boolean;

    /* ── CV Data ── */
    cvData: CVData;
    cvName: string;
    editingCvFileId: number | null; // null = new CV, number = editing existing

    /* ── Design Tokens ── */
    designTokens: CVDesignTokens;

    /* ── UI State ── */
    isEditing: boolean;
    zoomLevel: number;
    autosaveStatus: AutosaveStatus;
    isDirty: boolean;
    isDataSourceModalOpen: boolean;

    /* ── View actions ── */
    setView: (view: BuilderView) => void;
    selectTemplate: (id: string) => void;
    setSidebarTab: (tab: SidebarTab) => void;
    toggleSidebar: () => void;
    setShowSidebar: (show: boolean) => void;

    /* ── CV Data actions ── */
    setCvData: (data: CVData) => void;
    patchCvData: (partial: Partial<CVData>) => void;
    resetCvData: () => void;
    setCvName: (name: string) => void;
    setEditingCvFileId: (id: number | null) => void;
    updatePersonalInfo: (patch: Partial<CVData["personalInfo"]>) => void;
    updateSummary: (summary: string) => void;

    /* ── Section item CRUD ── */
    updateSectionItem: <S extends ArraySection>(
        section: S, itemId: string, patch: Partial<SectionItemMap[S]>,
    ) => void;
    addSectionItem: <S extends ArraySection>(
        section: S, item: SectionItemMap[S],
    ) => void;
    removeSectionItem: <S extends ArraySection>(
        section: S, itemId: string,
    ) => void;
    reorderSection: <S extends ArraySection>(
        section: S, orderedIds: string[],
    ) => void;

    /* ── Design Token actions ── */
    setDesignTokens: (tokens: CVDesignTokens) => void;
    updateToken: <K extends keyof CVDesignTokens>(key: K, value: CVDesignTokens[K]) => void;
    toggleSectionVisibility: (section: CVSection) => void;
    reorderSectionOrder: (newOrder: CVSection[]) => void;
    resetDesignTokens: () => void;

    /* ── UI actions ── */
    setIsEditing: (editing: boolean) => void;
    setZoomLevel: (zoom: number) => void;
    setAutosaveStatus: (status: AutosaveStatus) => void;
    setDataSourceModalOpen: (open: boolean) => void;

    /* ── Persistence ── */
    loadFromStorage: () => void;
    saveToStorage: () => void;
}

/* ─────────────────────────────────────────────────────────── */
/*  localStorage keys                                          */
/* ─────────────────────────────────────────────────────────── */

const STORAGE_KEY = "cv_builder_state";
const AUTOSAVE_DEBOUNCE_MS = 1_000;

/* ─────────────────────────────────────────────────────────── */
/*  Store implementation                                       */
/* ─────────────────────────────────────────────────────────── */

export const useCVBuilderStore = create<CVBuilderState>()(
    subscribeWithSelector((set, get) => ({
        /* ── Initial state ── */
        currentView: "gallery",
        selectedTemplateId: null,
        activeSidebarTab: "design",
        showSidebar: true,

        cvData: SAMPLE_CV_DATA,
        cvName: "CV của bạn",
        editingCvFileId: null,

        designTokens: DEFAULT_DESIGN_TOKENS,

        isEditing: true,
        zoomLevel: 100,
        autosaveStatus: "idle" as AutosaveStatus,
        isDirty: false,
        isDataSourceModalOpen: false,

        /* ── View actions ── */
        setView: (view) => set({ currentView: view }),

        selectTemplate: (id) => set({
            selectedTemplateId: id,
            currentView: "editor",
            isDataSourceModalOpen: true,
            editingCvFileId: null, // New template = new CV, don't overwrite existing
        }),

        setSidebarTab: (tab) => set({
            activeSidebarTab: tab,
            showSidebar: true,
        }),

        toggleSidebar: () => set((s) => ({ showSidebar: !s.showSidebar })),
        setShowSidebar: (show) => set({ showSidebar: show }),

        /* ── CV Data actions ── */
        setCvData: (data) => set({ cvData: data, isDirty: true }),

        patchCvData: (partial) =>
            set((s) => ({ cvData: { ...s.cvData, ...partial }, isDirty: true })),

        resetCvData: () => set({ cvData: DEFAULT_CV_DATA, isDirty: false, editingCvFileId: null }),

        setCvName: (name) => set({ cvName: name }),

        setEditingCvFileId: (id) => set({ editingCvFileId: id }),

        updatePersonalInfo: (patch) =>
            set((s) => ({
                cvData: {
                    ...s.cvData,
                    personalInfo: { ...s.cvData.personalInfo, ...patch },
                },
                isDirty: true,
            })),

        updateSummary: (summary) =>
            set((s) => ({
                cvData: { ...s.cvData, summary },
                isDirty: true,
            })),

        /* ── Section item CRUD ── */
        updateSectionItem: (section, itemId, patch) =>
            set((s) => {
                const list = (s.cvData[section] ?? []) as { id: string }[];
                const idx = list.findIndex((item) => item.id === itemId);
                if (idx === -1) return s;
                const updated = [...list];
                updated[idx] = { ...updated[idx], ...patch };
                return { cvData: { ...s.cvData, [section]: updated }, isDirty: true };
            }),

        addSectionItem: (section, item) =>
            set((s) => ({
                cvData: {
                    ...s.cvData,
                    [section]: [...((s.cvData[section] ?? []) as unknown[]), item],
                },
                isDirty: true,
            })),

        removeSectionItem: (section, itemId) =>
            set((s) => ({
                cvData: {
                    ...s.cvData,
                    [section]: ((s.cvData[section] ?? []) as { id: string }[]).filter(
                        (item) => item.id !== itemId,
                    ),
                },
                isDirty: true,
            })),

        reorderSection: (section, orderedIds) =>
            set((s) => {
                const list = (s.cvData[section] ?? []) as { id: string }[];
                const idMap = new Map(list.map((item) => [item.id, item]));
                const reordered = orderedIds.map((id) => idMap.get(id)).filter(Boolean);
                return { cvData: { ...s.cvData, [section]: reordered }, isDirty: true };
            }),

        /* ── Design Token actions ── */
        setDesignTokens: (tokens) => set({ designTokens: tokens, isDirty: true }),

        updateToken: (key, value) =>
            set((s) => ({
                designTokens: { ...s.designTokens, [key]: value },
                isDirty: true,
            })),

        toggleSectionVisibility: (section) =>
            set((s) => {
                const isHidden = s.designTokens.hiddenSections.includes(section);
                return {
                    designTokens: {
                        ...s.designTokens,
                        hiddenSections: isHidden
                            ? s.designTokens.hiddenSections.filter((ss) => ss !== section)
                            : [...s.designTokens.hiddenSections, section],
                    },
                    isDirty: true,
                };
            }),

        reorderSectionOrder: (newOrder) =>
            set((s) => ({
                designTokens: { ...s.designTokens, sectionOrder: newOrder },
                isDirty: true,
            })),

        resetDesignTokens: () => set({ designTokens: DEFAULT_DESIGN_TOKENS }),

        /* ── UI actions ── */
        setIsEditing: (editing) => set({ isEditing: editing }),
        setZoomLevel: (zoom) => set({ zoomLevel: Math.max(50, Math.min(200, zoom)) }),
        setAutosaveStatus: (status) => set({ autosaveStatus: status }),
        setDataSourceModalOpen: (open) => set({ isDataSourceModalOpen: open }),

        /* ── Persistence ── */
        loadFromStorage: () => {
            if (typeof window === "undefined") return;
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (!raw) return;
                const saved = JSON.parse(raw) as Partial<CVBuilderState>;
                set({
                    selectedTemplateId: saved.selectedTemplateId ?? null,
                    cvData: saved.cvData ?? DEFAULT_CV_DATA,
                    cvName: saved.cvName ?? "CV của bạn",
                    designTokens: saved.designTokens
                        ? { ...DEFAULT_DESIGN_TOKENS, ...saved.designTokens }
                        : DEFAULT_DESIGN_TOKENS,
                    // Always start at gallery when navigating to /cv-builder.
                    // User can click "Tiếp tục chỉnh sửa" to resume editing.
                    currentView: "gallery",
                });
            } catch {
                // ignore
            }
        },

        saveToStorage: () => {
            if (typeof window === "undefined") return;
            const { selectedTemplateId, cvData, cvName, designTokens } = get();
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    selectedTemplateId,
                    cvData,
                    cvName,
                    designTokens,
                    timestamp: Date.now(),
                }),
            );
        },
    })),
);

/* ─────────────────────────────────────────────────────────── */
/*  Autosave subscriber                                        */
/* ─────────────────────────────────────────────────────────── */

export function initBuilderAutosave() {
    let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const unsubscribe = useCVBuilderStore.subscribe(
        (s) => ({ cvData: s.cvData, designTokens: s.designTokens, cvName: s.cvName }),
        () => {
            const { setAutosaveStatus, saveToStorage } = useCVBuilderStore.getState();
            setAutosaveStatus("saving");

            if (autosaveTimer) clearTimeout(autosaveTimer);
            if (idleTimer) clearTimeout(idleTimer);
            autosaveTimer = setTimeout(() => {
                autosaveTimer = null;
                try {
                    saveToStorage();
                    setAutosaveStatus("saved");
                    idleTimer = setTimeout(() => {
                        idleTimer = null;
                        setAutosaveStatus("idle");
                    }, 2000);
                } catch {
                    setAutosaveStatus("error");
                }
            }, AUTOSAVE_DEBOUNCE_MS);
        },
        { equalityFn: (a, b) => a.cvData === b.cvData && a.designTokens === b.designTokens && a.cvName === b.cvName },
    );

    return () => {
        unsubscribe();
        if (autosaveTimer) clearTimeout(autosaveTimer);
        if (idleTimer) clearTimeout(idleTimer);
    };
}
