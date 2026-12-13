/**
 * ═════════════════════════════════════════════════════════
 *  Interview Hooks — State management for interview API
 *  Provides loading/error/data state for each operation.
 *  Uses useState-based approach (no React Query dependency).
 * ═════════════════════════════════════════════════════════
 */

"use client";

import { getErrorMessage } from "@/shared/lib/api-error";
import { useCallback,useEffect,useRef,useState } from "react";
import { interviewService } from "../api/interviewService";
import type {
CreateInterviewRequest,
InterviewResponse,
InterviewStatus,
UpdateInterviewRequest,
} from "../types/interview-types";

// ─── Shared State Type ───────────────────────────────

interface AsyncState<T> {
    data: T | null;
    isLoading: boolean;
    error: string | null;
}

// ─── Query Hooks ─────────────────────────────────────

/** Fetch interviews for the current authenticated user */
export function useMyInterviews() {
    const [state, setState] = useState<AsyncState<InterviewResponse[]>>({
        data: null,
        isLoading: true,
        error: null,
    });
    const mountedRef = useRef(true);

    const fetch = useCallback(async () => {
        setState((s) => ({ ...s, isLoading: true, error: null }));
        try {
            const data = await interviewService.getMy();
            if (mountedRef.current) {
                setState({ data, isLoading: false, error: null });
            }
        } catch (err) {
            if (mountedRef.current) {
                setState({ data: null, isLoading: false, error: getErrorMessage(err) });
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        fetch();
        return () => {
            mountedRef.current = false;
        };
    }, [fetch]);

    return { ...state, refetch: fetch };
}

/** Fetch interviews for a specific application */
export function useInterviewsByApplication(applicationId: number | null) {
    const [state, setState] = useState<AsyncState<InterviewResponse[]>>({
        data: null,
        isLoading: false,
        error: null,
    });
    const reqIdRef = useRef(0);

    const fetch = useCallback(async () => {
        if (!applicationId) {
            setState({ data: null, isLoading: false, error: null });
            return;
        }
        const reqId = ++reqIdRef.current;
        setState((s) => ({ ...s, isLoading: true, error: null }));
        try {
            const data = await interviewService.getByApplication(applicationId);
            if (reqId === reqIdRef.current) {
                setState({ data, isLoading: false, error: null });
            }
        } catch (err) {
            if (reqId === reqIdRef.current) {
                setState({ data: null, isLoading: false, error: getErrorMessage(err) });
            }
        }
    }, [applicationId]);

    useEffect(() => {
        fetch();
        return () => {
            reqIdRef.current += 1;
        };
    }, [fetch]);

    return { ...state, refetch: fetch };
}

// ─── Mutation Hooks ──────────────────────────────────

/** Create a new interview room */
export function useCreateInterview() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mutate = useCallback(async (data: CreateInterviewRequest) => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await interviewService.create(data);
            setIsLoading(false);
            return result;
        } catch (err) {
            const message = getErrorMessage(err);
            setError(message);
            setIsLoading(false);
            throw err;
        }
    }, []);

    return { mutate, isLoading, error };
}

/** Update an existing interview */
export function useUpdateInterview() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mutate = useCallback(async (id: number, data: UpdateInterviewRequest) => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await interviewService.update(id, data);
            setIsLoading(false);
            return result;
        } catch (err) {
            const message = getErrorMessage(err);
            setError(message);
            setIsLoading(false);
            throw err;
        }
    }, []);

    return { mutate, isLoading, error };
}

/** Change interview status */
export function useChangeInterviewStatus() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mutate = useCallback(async (id: number, status: InterviewStatus) => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await interviewService.changeStatus(id, status);
            setIsLoading(false);
            return result;
        } catch (err) {
            const message = getErrorMessage(err);
            setError(message);
            setIsLoading(false);
            throw err;
        }
    }, []);

    return { mutate, isLoading, error };
}

/** Delete an interview */
export function useDeleteInterview() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mutate = useCallback(async (id: number) => {
        setIsLoading(true);
        setError(null);
        try {
            await interviewService.delete(id);
            setIsLoading(false);
        } catch (err) {
            const message = getErrorMessage(err);
            setError(message);
            setIsLoading(false);
            throw err;
        }
    }, []);

    return { mutate, isLoading, error };
}
