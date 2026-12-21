import { Link } from '@inertiajs/react';

export default function NavLink({
    active = false,
    className = '',
    children,
    ...props
}) {
    return (
        <Link
            {...props}
            className={
                'inline-flex items-center border-b-2 px-1 pt-1 text-sm font-medium leading-5 transition duration-150 ease-in-out focus:outline-none ' +
                (active
                    ? 'border-indigo-400 text-ink-900 focus:border-indigo-700'
                    : 'border-transparent text-ink-500 hover:border-ink-300 hover:text-ink-700 focus:border-ink-300 focus:text-ink-700') +
                className
            }
        >
            {children}
        </Link>
    );
}
