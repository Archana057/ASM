import { useCallback, useEffect, useState } from 'react';
import { settingsAPI } from '../services/api';
import { sanitizeDepartmentList, toCanonicalDepartment } from '../utils/departments';

const useDepartments = () => {
    const [departments, setDepartments] = useState([]);

    useEffect(() => {
        let mounted = true;

        const fetchDepartments = async () => {
            try {
                const { data } = await settingsAPI.getDepartments();
                const list = Array.isArray(data) ? data : data?.departments;
                if (mounted) setDepartments(sanitizeDepartmentList(list));
                return;
            } catch (error) {
                // fallback handled below
            }

            try {
                const { data } = await settingsAPI.get();
                if (mounted) setDepartments(sanitizeDepartmentList(data?.departments));
            } catch (error) {
                if (mounted) setDepartments([]);
            }
        };

        fetchDepartments();
        return () => {
            mounted = false;
        };
    }, []);

    const canonicalizeDepartment = useCallback(
        (value) => toCanonicalDepartment(value, departments),
        [departments]
    );

    return { departments, canonicalizeDepartment };
};

export default useDepartments;

