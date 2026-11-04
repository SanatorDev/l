import { useEffect, useState } from "react";

type User = { id: number; name: string; email: string };
declare function fetchUsers(query: string, signal: AbortSignal): Promise<User[]>;

const UserSearch = () => {
    const [search, setSearch] = useState('');
    const [users, setUsers] = useState<User[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    useEffect(() => {
        setIsLoading(true);
        const timeoutId = setTimeout(() => {
            if (search.trim().length === 0) {
                setUsers([]);
                setError(null);
                setIsLoading(false);
                return;
            }
            fetchUsers(search, new AbortController().signal).then(setUsers).catch((error) => {
                setError(`Error fetching users: ${error.message}`);
            }).finally(() => {
                setIsLoading(false);
            });
        }, 300);

        return () => {
            clearTimeout(timeoutId);
            setIsLoading(false);
        };
    }, [search]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        setSearch(event.currentTarget.value);
    }

    return (
        <div>
            <input type="text" onKeyDown={handleKeyDown} />
            {error && <p>{error}</p>}
            {isLoading && <p>Loading...</p>}
            {!isLoading && !error && users.length > 0 && <ul>
                {users.map((user) => (
                    <li key={user.id}>{user.name} - {user.email}</li>
                ))}
            </ul>}
        </div>
    )
}

export default UserSearch;