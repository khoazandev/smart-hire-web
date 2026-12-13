import { getErrorMessage } from '@/shared/lib/api-error';
import { create } from 'zustand';
import { companyApi } from '../api/company-api';
import { Company,DEFAULT_COMPANY,type SocialLink } from '../types/company';

interface CompanyStore {
    company: Company;
    isEditing: boolean;
    isLoading: boolean;
    error: string | null;
    fetchMyCompany: () => Promise<void>;
    saveCompany: (directUpdates?: Partial<Company>) => Promise<void>;
    uploadLogo: (file: File) => Promise<void>;
    uploadCover: (file: File) => Promise<void>;
    setCompany: (company: Company) => void;
    updateField: <K extends keyof Company>(field: K, value: Company[K]) => void;
    setEditing: (editing: boolean) => void;
    resetToDefault: () => void;
}

export const useCompanyStore = create<CompanyStore>((set, get) => ({
    company: DEFAULT_COMPANY,
    isEditing: false,
    isLoading: false,
    error: null,

    fetchMyCompany: async () => {
        set({ isLoading: true, error: null });
        try {
            const companies = await companyApi.getMyCompanies();
            if (companies.length > 0) {
                const res = companies[0];
                set({
                    company: {
                        ...DEFAULT_COMPANY,
                        id: res.id.toString(),
                        name: res.name,
                        industry: res.industry || '',
                        size: (res.companySize as Company['size']) || 'STARTUP',
                        location: res.city || res.address || '',
                        address: res.address || '',
                        about: res.description || '',
                        website: res.website || '',
                        tagline: res.tagline || '',
                        email: res.email || '',
                        phone: res.phone || '',
                        founded: res.founded || '',
                        techStack: res.techStack || [],
                        benefits: res.benefits || [],
                        socialLinks: (res.socialLinks as SocialLink[]) || [],
                        logoUrl: res.logoUrl || undefined,
                        coverUrl: res.coverUrl || undefined,
                    }
                });
            } else {
                set({ company: DEFAULT_COMPANY });
            }
        } catch (err) {
            set({ error: getErrorMessage(err, 'Không thể tải thông tin công ty') });
        } finally {
            set({ isLoading: false });
        }
    },

    saveCompany: async (directUpdates?: Partial<Company>) => {
        const currentCompany = get().company;
        const companyToSave = directUpdates ? { ...currentCompany, ...directUpdates } : currentCompany;
        
        set({ isLoading: true, error: null });
        try {
            const payload = {
                name: companyToSave.name,
                description: companyToSave.about,
                website: companyToSave.website,
                industry: companyToSave.industry,
                companySize: companyToSave.size,
                address: companyToSave.address || companyToSave.location,
                city: companyToSave.location,
                tagline: companyToSave.tagline,
                email: companyToSave.email,
                phone: companyToSave.phone,
                founded: companyToSave.founded,
                techStack: companyToSave.techStack,
                benefits: companyToSave.benefits,
                socialLinks: companyToSave.socialLinks,
                coverUrl: companyToSave.coverUrl,
            };
            if (companyToSave.id && Number.isFinite(Number(companyToSave.id))) {
                await companyApi.updateCompany(Number(companyToSave.id), payload);
                if (directUpdates) {
                    set((state) => ({ company: { ...state.company, ...directUpdates } }));
                }
            } else {
                const res = await companyApi.createCompany(payload);
                set((state) => ({ company: { ...state.company, ...directUpdates, id: res.id.toString() } }));
            }
            set({ isEditing: false });
        } catch (err) {
            set({ error: getErrorMessage(err, 'Không thể lưu thông tin công ty') });
            throw err;
        } finally {
            set({ isLoading: false });
        }
    },

    uploadLogo: async (file: File) => {
        const companyId = Number(get().company.id);
        if (!Number.isFinite(companyId) || companyId <= 0) return;
        set({ isLoading: true, error: null });
        try {
            const res = await companyApi.uploadLogo(companyId, file);
            set((state) => ({ company: { ...state.company, logoUrl: res.logoUrl || undefined } }));
        } catch (err) {
            set({ error: getErrorMessage(err, 'Không thể tải logo lên') });
            throw err;
        } finally {
            set({ isLoading: false });
        }
    },

    uploadCover: async (file: File) => {
        const companyId = Number(get().company.id);
        if (!Number.isFinite(companyId) || companyId <= 0) return;
        set({ isLoading: true, error: null });
        try {
            const res = await companyApi.uploadCover(companyId, file);
            set((state) => ({ company: { ...state.company, coverUrl: res.coverUrl || undefined } }));
        } catch (err) {
            set({ error: getErrorMessage(err, 'Không thể tải ảnh bìa lên') });
            throw err;
        } finally {
            set({ isLoading: false });
        }
    },

    setCompany: (company) => set({ company }),

    updateField: (field, value) => {
        set((state) => ({
            company: { ...state.company, [field]: value },
        }));
    },

    setEditing: (editing) => set({ isEditing: editing }),

    resetToDefault: () => set({ company: DEFAULT_COMPANY, isEditing: false, error: null }),
}));
