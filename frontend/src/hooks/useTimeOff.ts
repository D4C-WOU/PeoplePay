import { apiRequest } from "@/lib/api";
import { useFetch } from "@/hooks/useFetch";
import type {
  TimeOffAllocation,
  TimeOffRequest,
  TimeOffType,
} from "@/types/time-off";

/**
 * Django returns database IDs as numbers, while the frontend uses strings
 * for IDs consistently across employees, contracts, and time-off records.
 */
type BackendTimeOffType = Omit<TimeOffType, "id"> & {
  id: number | string;
};

type BackendAllocation = Omit<
  TimeOffAllocation,
  "id" | "employee_id" | "time_off_type_id" | "used_days"
> & {
  id: number | string;
  employee: number | string;
  time_off_type: number | string;
  taken_days?: number | string | null;
  used_days?: number | string | null;
  allocated_days: number | string;
  remaining_days?: number | string | null;
  valid_from?: string | null;
};

type BackendRequest = Omit<
  TimeOffRequest,
  "id" | "employee_id" | "time_off_type_id" | "requested_days"
> & {
  id: number | string;
  employee?: number | string | null;
  time_off_type: number | string;
  duration_days?: number | string | null;
  requested_days?: number | string | null;
};

function mapTimeOffType(item: BackendTimeOffType): TimeOffType {
  return {
    ...item,
    id: String(item.id),
  };
}

function mapAllocation(item: BackendAllocation): TimeOffAllocation {
  const allocatedDays = Number(item.allocated_days ?? 0);
  const usedDays = Number(item.taken_days ?? item.used_days ?? 0);

  return {
    ...item,
    id: String(item.id),
    employee_id: String(item.employee),
    time_off_type_id: String(item.time_off_type),
    allocated_days: allocatedDays,
    used_days: usedDays,
    remaining_days: Number(
      item.remaining_days ?? allocatedDays - usedDays,
    ),
    year: item.valid_from
      ? Number(item.valid_from.slice(0, 4))
      : item.year,
  };
}

function mapRequest(item: BackendRequest): TimeOffRequest {
  return {
    ...item,
    id: String(item.id),
    employee_id: item.employee == null ? "" : String(item.employee),
    time_off_type_id: String(item.time_off_type),
    requested_days: Number(
      item.duration_days ?? item.requested_days ?? 0,
    ),
  };
}

/** Fetch configured leave types. Pass true to return active types only. */
export function useTimeOffTypes(activeOnly = false) {
  return useFetch<TimeOffType[]>(
    async () => {
      const data = await apiRequest<BackendTimeOffType[]>(
        "/time-off/types",
        {
          params: {
            is_active: activeOnly ? true : undefined,
          },
        },
      );

      return data.map(mapTimeOffType);
    },
    [activeOnly],
  );
}

/** Fetch allocations, optionally filtered by employee and year. */
export function useAllocations(params?: {
  employee_id?: string;
  year?: number;
}) {
  return useFetch<TimeOffAllocation[]>(
    async () => {
      const data = await apiRequest<BackendAllocation[]>(
        "/time-off/allocations",
        {
          params: {
            employee: params?.employee_id,
            year: params?.year,
          },
        },
      );

      return data.map(mapAllocation);
    },
    [params?.employee_id, params?.year],
  );
}

/** Fetch requests, optionally filtered by employee and status. */
export function useTimeOffRequests(params?: {
  employee_id?: string;
  status?: string;
}) {
  return useFetch<TimeOffRequest[]>(
    async () => {
      const data = await apiRequest<BackendRequest[]>(
        "/time-off/requests",
        {
          params: {
            employee: params?.employee_id,
            status: params?.status,
          },
        },
      );

      return data.map(mapRequest);
    },
    [params?.employee_id, params?.status],
  );
}

/**
 * Fetch leave history for the currently authenticated employee.
 * This uses the employee-scoped endpoint rather than the HR-wide request list.
 */
export function useMyTimeOff() {
  return useFetch<TimeOffRequest[]>(
    async () => {
      const data = await apiRequest<
        Array<{
          id: number | string;
          time_off_type: number | string;
          time_off_type_name?: string;
          start_date: string;
          end_date: string;
          requested_days?: number | string;
          duration_days?: number | string;
          reason?: string | null;
          status: TimeOffRequest["status"];
          reviewed_at?: string | null;
          created_at?: string;
        }>
      >("/me/time-off");

      return data.map((request): TimeOffRequest => ({
        id: String(request.id),
        employee_id: "",
        time_off_type_id: String(request.time_off_type),
        time_off_type_name: request.time_off_type_name,
        start_date: request.start_date,
        end_date: request.end_date,
        requested_days: Number(
          request.requested_days ?? request.duration_days ?? 0,
        ),
        reason: request.reason,
        status: request.status,
        reviewed_at: request.reviewed_at,
        created_at: request.created_at,
      }));
    },
    [],
  );
}

/** API operations used by the time-off management screens. */
export const timeOffApi = {
  createType: (data: Partial<TimeOffType>) =>
    apiRequest<TimeOffType>("/time-off/types", {
      method: "POST",
      body: data,
    }),

  createAllocation: (data: Partial<TimeOffAllocation>) =>
    apiRequest<TimeOffAllocation>("/time-off/allocations", {
      method: "POST",
      body: {
        employee: data.employee_id,
        time_off_type: data.time_off_type_id,
        allocated_days: data.allocated_days,
        valid_from: data.year
          ? `${data.year}-01-01`
          : data.valid_from,
        valid_to: data.year
          ? `${data.year}-12-31`
          : data.valid_to,
        status: data.status,
      },
    }),

  createRequest: (data: Partial<TimeOffRequest>) =>
    apiRequest<TimeOffRequest>("/time-off/requests", {
      method: "POST",
      body: {
        employee: data.employee_id,
        time_off_type: data.time_off_type_id,
        start_date: data.start_date,
        end_date: data.end_date,
        reason: data.reason,
      },
    }),

  approve: (id: string) =>
    apiRequest<TimeOffRequest>(`/time-off/requests/${id}/approve`, {
      method: "POST",
    }),

  reject: (id: string) =>
    apiRequest<TimeOffRequest>(`/time-off/requests/${id}/reject`, {
      method: "POST",
    }),
};
