"use client";

import { toSafeHttpUrl } from '@/shared/utils/sanitize';
import { Award,Briefcase,GraduationCap,Languages,Mail,MapPin,Phone,ShieldCheck } from 'lucide-react';
import { useEditableCV } from '../../hooks/useEditableCV';
import { CVSection,useSectionLayout } from '../../hooks/useSectionLayout';
import { formatDateRange } from '../../utils/format-date';
import { CVSectionWrapper } from '../CVSectionWrapper';
import { CVItemWrapper } from '../inline-edit/CVItemWrapper';
import { skillLevelToPercent, type TemplateProps } from './template-props';

export function ModernSalesTemplate({ data, editable, onDataChange, sectionOrder, hiddenSections, showSectionToolbar, onSectionAction }: TemplateProps) {
    const { personalInfo, summary, experience, education, skills, projects, languages, certifications, awards } = data;
    const e = useEditableCV({ data, editable, onDataChange });
    const { isVisible, sectionIndex, totalVisible: _totalVisible } = useSectionLayout(sectionOrder, hiddenSections);

    const getSkillLevel = skillLevelToPercent;

    const sidebarSections: { key: CVSection; visible: boolean }[] = [
        { key: 'summary', visible: isVisible('summary') && !!summary },
        { key: 'skills', visible: isVisible('skills') && skills.length > 0 },
        { key: 'languages', visible: isVisible('languages') && !!languages && languages.length > 0 },
    ];

    const mainSections: { key: CVSection; visible: boolean }[] = [
        { key: 'projects', visible: isVisible('projects') && projects.length > 0 },
        { key: 'experience', visible: isVisible('experience') && experience.length > 0 },
        { key: 'education', visible: isVisible('education') && education.length > 0 },
        { key: 'certifications', visible: isVisible('certifications') && !!certifications && certifications.length > 0 },
        { key: 'awards', visible: isVisible('awards') && !!awards && awards.length > 0 },
    ];

    const sortedSidebar = sidebarSections.filter(s => s.visible).sort((a, b) => sectionIndex(a.key) - sectionIndex(b.key));
    const sortedMain = mainSections.filter(s => s.visible).sort((a, b) => sectionIndex(a.key) - sectionIndex(b.key));

    const renderSidebarSection = (key: CVSection, columnItems: CVSection[]) => {
        const colIndex = columnItems.indexOf(key);
        const colTotal = columnItems.length;
        switch (key) {
            case 'summary':
                return (
                    <CVSectionWrapper key="summary" section="summary" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections}>
                    <section>
                        <h3 className="text-lg font-bold uppercase border-b border-emerald-400 pb-2 mb-4">
                            Mục tiêu nghề nghiệp
                        </h3>
                        <div className="text-sm text-emerald-50 leading-relaxed">
                            {e.summaryField()}
                        </div>
                    </section>
                    </CVSectionWrapper>
                );
            case 'skills':
                return (
                    <CVSectionWrapper key="skills" section="skills" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections} onAddItem={e.arrayHelpers.addSkill}>
                    <section>
                        <h3 className="text-lg font-bold uppercase border-b border-emerald-400 pb-2 mb-4">
                            Kỹ năng
                        </h3>
                        <div className="space-y-3">
                            {skills.map((skill) => (
                                <CVItemWrapper key={skill.id} onRemove={() => e.arrayHelpers.removeSkillById(skill.id)} editable={editable}>
                                <div>
                                    <div className="flex justify-between text-sm font-semibold mb-1">
                                        <span>{e.skillField(skill.id, 'name')}</span>
                                    </div>
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <div
                                                key={star}
                                                className={`h-2.5 w-6 rounded-sm ${star * 20 <= getSkillLevel(skill.level) ? 'bg-white' : 'bg-emerald-800/30'}`}
                                            />
                                        ))}
                                    </div>
                                </div>
                                </CVItemWrapper>
                            ))}
                        </div>
                    </section>
                    </CVSectionWrapper>
                );
            case 'languages':
                return languages && languages.length > 0 ? (
                    <CVSectionWrapper key="languages" section="languages" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections} onAddItem={e.arrayHelpers.addLanguage}>
                    <section>
                        <h3 className="text-lg font-bold uppercase border-b border-emerald-400 pb-2 mb-4 flex items-center gap-2">
                            <Languages className="w-5 h-5" />
                            Ngôn ngữ
                        </h3>
                        <div className="space-y-2 text-sm">
                            {languages.map((lang) => (
                                <CVItemWrapper key={lang.id} onRemove={() => e.arrayHelpers.removeLanguageById(lang.id)} editable={editable}>
                                <div className="flex justify-between">
                                    <span>{e.langField(lang.id, 'name')}</span>
                                    <span className="text-emerald-200 text-xs">{e.langField(lang.id, 'level')}</span>
                                </div>
                                </CVItemWrapper>
                            ))}
                        </div>
                    </section>
                    </CVSectionWrapper>
                ) : null;
            default:
                return null;
        }
    };

    const renderMainSection = (key: CVSection, columnItems: CVSection[]) => {
        const colIndex = columnItems.indexOf(key);
        const colTotal = columnItems.length;
        switch (key) {
            case 'projects':
                return (
                    <CVSectionWrapper key="projects" section="projects" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections} onAddItem={e.arrayHelpers.addProject}>
                    <section>
                        <h3 className="text-xl font-bold text-[#0fa3b1] uppercase flex items-center gap-3 mb-6">
                            <span className="p-2 bg-[#0fa3b1] text-white rounded-lg"><Award className="w-5 h-5" /></span>
                            Thành tích nổi bật
                        </h3>
                        <div className="grid grid-cols-2 gap-4 mb-8">
                            {projects.map((proj, idx) => (
                                <CVItemWrapper key={proj.id} onRemove={() => e.arrayHelpers.removeProject(idx)} editable={editable}>
                                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-center text-center hover:shadow-md transition-shadow">
                                    <div className="text-3xl font-bold text-[#0fa3b1] mb-1">{e.projectField(idx, 'name')}</div>
                                    <div className="text-xs text-slate-500 font-medium uppercase">{e.projectField(idx, 'description')}</div>
                                </div>
                                </CVItemWrapper>
                            ))}
                        </div>
                    </section>
                    </CVSectionWrapper>
                );
            case 'experience':
                return (
                    <CVSectionWrapper key="experience" section="experience" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections} onAddItem={e.arrayHelpers.addExperience}>
                    <section>
                        <h3 className="text-xl font-bold text-[#0fa3b1] uppercase flex items-center gap-3 mb-6">
                            <span className="p-2 bg-[#0fa3b1] text-white rounded-lg"><Briefcase className="w-5 h-5" /></span>
                            Kinh nghiệm làm việc
                        </h3>
                        <div className="space-y-8 border-l-2 border-slate-200 pl-6 ml-4">
                            {experience.map((exp, idx) => (
                                <CVItemWrapper key={exp.id} onRemove={() => e.arrayHelpers.removeExperience(idx)} editable={editable}>
                                <div className="relative group">
                                    <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-white border-4 border-[#0fa3b1] group-hover:scale-125 transition-transform" />
                                    <div className="font-bold text-gray-800 text-lg uppercase mb-1">{e.expField(idx, 'company')}</div>
                                    <div className="text-[#0fa3b1] font-bold mb-2 uppercase tracking-wide text-sm">{e.expField(idx, 'position')}</div>
                                    <div className="text-xs font-bold text-slate-500 mb-2">
                                        {formatDateRange(exp.startDate, exp.isCurrent ? undefined : exp.endDate, exp.isCurrent)}
                                    </div>
                                    <div className="text-slate-600 whitespace-pre-line leading-relaxed text-sm bg-white p-5 rounded-xl shadow-sm border-l-4 border-l-[#0fa3b1]">
                                        {e.expField(idx, 'description')}
                                    </div>
                                </div>
                                </CVItemWrapper>
                            ))}
                        </div>
                    </section>
                    </CVSectionWrapper>
                );
            case 'education':
                return (
                    <CVSectionWrapper key="education" section="education" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections} onAddItem={e.arrayHelpers.addEducation}>
                    <section>
                        <h3 className="text-xl font-bold text-[#0fa3b1] uppercase flex items-center gap-3 mb-6 mt-8">
                            <span className="p-2 bg-[#0fa3b1] text-white rounded-lg"><GraduationCap className="w-5 h-5" /></span>
                            Học vấn
                        </h3>
                        <div className="space-y-6">
                            {education.map((edu, idx) => (
                                <CVItemWrapper key={edu.id} onRemove={() => e.arrayHelpers.removeEducation(idx)} editable={editable}>
                                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center">
                                    <div>
                                        <div className="font-bold text-gray-800 text-lg">{e.eduField(idx, 'school')}</div>
                                        <div className="text-[#0fa3b1] font-semibold text-sm">{e.eduField(idx, 'degree')}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-slate-500 text-xs font-bold bg-slate-100 px-2 py-1 rounded">
                                            {formatDateRange(edu.startDate, edu.endDate)}
                                        </div>
                                    </div>
                                </div>
                                </CVItemWrapper>
                            ))}
                        </div>
                    </section>
                    </CVSectionWrapper>
                );
            case 'certifications':
                return certifications && certifications.length > 0 ? (
                    <CVSectionWrapper key="certifications" section="certifications" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections} onAddItem={e.arrayHelpers.addCertification}>
                    <section>
                        <h3 className="text-xl font-bold text-[#0fa3b1] uppercase flex items-center gap-3 mb-6 mt-8">
                            <span className="p-2 bg-[#0fa3b1] text-white rounded-lg"><ShieldCheck className="w-5 h-5" /></span>
                            Chứng chỉ
                        </h3>
                        <div className="space-y-4">
                            {certifications.map((cert, idx) => (
                                <CVItemWrapper key={cert.id} onRemove={() => e.arrayHelpers.removeCertification(idx)} editable={editable}>
                                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                                    <div className="font-bold text-gray-800">{e.certField(idx, 'name')}</div>
                                    <div className="text-sm text-slate-500">{e.certField(idx, 'issuer')} · {e.certField(idx, 'date')}</div>
                                </div>
                                </CVItemWrapper>
                            ))}
                        </div>
                    </section>
                    </CVSectionWrapper>
                ) : null;
            case 'awards':
                return awards && awards.length > 0 ? (
                    <CVSectionWrapper key="awards" section="awards" index={colIndex} total={colTotal} columnSections={columnItems} showToolbar={showSectionToolbar} onAction={onSectionAction} hiddenSections={hiddenSections} onAddItem={e.arrayHelpers.addAward}>
                    <section>
                        <h3 className="text-xl font-bold text-[#0fa3b1] uppercase flex items-center gap-3 mb-6 mt-8">
                            <span className="p-2 bg-[#0fa3b1] text-white rounded-lg"><Award className="w-5 h-5" /></span>
                            Danh hiệu & Giải thưởng
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            {awards.map((award, idx) => (
                                <CVItemWrapper key={award.id} onRemove={() => e.arrayHelpers.removeAward(idx)} editable={editable}>
                                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                                    <div className="font-bold text-gray-800">{e.awardField(idx, 'title')}</div>
                                    <div className="text-sm text-slate-500">{e.awardField(idx, 'issuer')} · {e.awardField(idx, 'date')}</div>
                                </div>
                                </CVItemWrapper>
                            ))}
                        </div>
                    </section>
                    </CVSectionWrapper>
                ) : null;
            default:
                return null;
        }
    };

    return (
        <div className="w-full bg-white min-h-[1000px] grid grid-cols-12 text-slate-800 font-sans">
            <div className="col-span-4 bg-[#0fa3b1] text-white p-6 space-y-8 flex flex-col h-full">
                <div className="w-48 h-48 mx-auto bg-white rounded-3xl overflow-hidden shadow-lg p-1">
                    {e.avatarField("rounded-2xl", { size: "w-full h-full" })}
                </div>
                <div className="text-center">
                    <h1 className="text-2xl font-bold uppercase mb-1">{e.personalField('fullName')}</h1>
                    <div className="text-emerald-100 uppercase tracking-widest text-xs font-semibold">{e.personalField('title')}</div>
                </div>
                <section>
                    <h3 className="text-lg font-bold uppercase border-b border-emerald-400 pb-2 mb-4 flex items-center gap-2">
                        Thông tin liên hệ
                    </h3>
                    <div className="space-y-3 text-sm">
                        {personalInfo.additionalInfo?.map((info, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-white rounded-full flex-shrink-0" />
                                <span>{info.value}</span>
                            </div>
                        ))}
                        {personalInfo.phone && (
                            <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 flex-shrink-0" />
                                <span>{e.personalField('phone')}</span>
                            </div>
                        )}
                        {personalInfo.email && (
                            <div className="flex items-center gap-2">
                                <Mail className="w-4 h-4 flex-shrink-0" />
                                <span className="truncate">{e.personalField('email')}</span>
                            </div>
                        )}
                        {personalInfo.location && (
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 flex-shrink-0" />
                                <span>{e.personalField('location')}</span>
                            </div>
                        )}
                        {personalInfo.socials?.map((social) => {
                            const safeSocialUrl = toSafeHttpUrl(social.url);
                            return (
                                <div key={social.id} className="flex items-center gap-2">
                                    <span className="font-bold text-[10px] w-4 text-center">{social.network === 'LinkedIn' ? 'IN' : social.network[0]}</span>
                                    {safeSocialUrl ? (
                                        <a href={safeSocialUrl} target="_blank" rel="noopener noreferrer" className="hover:underline truncate">
                                            {social.url}
                                        </a>
                                    ) : (
                                        <span className="truncate">{social.url}</span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>
                {sortedSidebar.map(s => renderSidebarSection(s.key, sortedSidebar.map(x => x.key)))}
            </div>
            <div className="col-span-8 p-10 space-y-10 bg-[#f4f7f6]">
                {sortedMain.map(s => renderMainSection(s.key, sortedMain.map(x => x.key)))}
            </div>
        </div>
    );
}
