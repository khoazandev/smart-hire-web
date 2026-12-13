"use client";

import { OnboardingCvData } from "@/features/onboarding/api/onboarding-api";
import { OnboardingLayout } from "@/features/onboarding/components/onboarding-layout";
import { StepActivation } from "@/features/onboarding/components/step-activation";
import { StepComplete } from "@/features/onboarding/components/step-complete";
import { StepExperience } from "@/features/onboarding/components/step-experience";
import { StepRole } from "@/features/onboarding/components/step-role";
import { StepVerifyCV } from "@/features/onboarding/components/step-verify-cv";
import { StepWelcome } from "@/features/onboarding/components/step-welcome";
import { AnimatePresence } from "framer-motion";
import { useState } from "react";

export default function OnboardingPage() {
    const [currentStep, setCurrentStep] = useState(0);
    const [preferences, setPreferences] = useState({
        activationMethod: null as "ai" | "manual" | null,
        role: null as string | null,
        experience: null as string | null,
        cvData: null as OnboardingCvData | null,
    });

    const handleNext = () => setCurrentStep((prev) => prev + 1);
    const handleBack = () => setCurrentStep((prev) => Math.max(0, prev - 1));

    return (
        <OnboardingLayout>
            <AnimatePresence mode="wait">
                {currentStep === 0 && (
                    <StepWelcome key="welcome" onNext={handleNext} />
                )}
                {currentStep === 1 && (
                    <StepRole
                        key="role"
                        onNext={handleNext}
                        onBack={handleBack}
                        selectedRole={preferences.role}
                        onSelectRole={(role) => setPreferences((prev) => ({ ...prev, role }))}
                    />
                )}
                {currentStep === 2 && (
                    <StepExperience
                        key="experience"
                        onNext={handleNext}
                        onBack={handleBack}
                        selectedExperience={preferences.experience}
                        onSelectExperience={(exp) => setPreferences((prev) => ({ ...prev, experience: exp }))}
                    />
                )}
                {currentStep === 3 && (
                    <StepActivation
                        key="activation"
                        onNext={(method, data) => {
                            setPreferences((prev) => ({ ...prev, activationMethod: method, cvData: data || null }));
                            if (method === "manual" || !data) {
                                setCurrentStep(5); // Skip verify if manual or no parsed CV data
                            } else {
                                handleNext(); // Go to verify (step 4)
                            }
                        }}
                        onBack={handleBack}
                    />
                )}
                {currentStep === 4 && preferences.activationMethod === "ai" && preferences.cvData && (
                    <StepVerifyCV
                        key="verify"
                        cvData={preferences.cvData}
                        onNext={(data) => {
                            setPreferences((prev) => ({ ...prev, cvData: data }));
                            setCurrentStep(5);
                        }}
                        onBack={() => setCurrentStep(3)}
                    />
                )}
                {currentStep === 5 && (
                    <StepComplete
                        key="complete"
                        preferences={preferences}
                    />
                )}
            </AnimatePresence>
        </OnboardingLayout>
    );
}
