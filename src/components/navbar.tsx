'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, LayoutDashboard, Users, LogOut, ShoppingBag } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function Navbar() {
    const pathname = usePathname()
    // Hide on login page
    if (pathname === '/login') return null

    const navItems = [
        { href: '/trips', label: 'Trips', icon: Home },
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/vendors', label: 'Vendors', icon: Users },
    ]

    return (
        <>
            {/* DESKTOP SIDEBAR / TOPBAR */}
            <nav className="hidden md:flex fixed top-0 w-full h-16 bg-background/95 backdrop-blur border-b z-50 items-center justify-between px-6">
                <div className="flex items-center gap-2 font-bold text-xl">
                    <ShoppingBag className="w-6 h-6" />
                    <span>SourcingApp</span>
                </div>
                <div className="flex items-center gap-6">
                    {navItems.map(item => {
                        const Icon = item.icon
                        const isActive = pathname.startsWith(item.href)
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary",
                                    isActive ? "text-primary" : "text-muted-foreground"
                                )}
                            >
                                <Icon className="w-4 h-4" />
                                {item.label}
                            </Link>
                        )
                    })}
                    <form action="/auth/signout" method="post">
                        {/* Assuming we have a signout route or using supabase client directly */}
                        <button className="text-sm font-medium text-destructive hover:text-destructive/80">
                            Sign Out
                        </button>
                    </form>
                </div>
            </nav>

            {/* MOBILE BOTTOM BAR */}
            <nav className="md:hidden fixed bottom-0 w-full bg-background border-t z-50 flex justify-around items-center h-16 pb-safe">
                {navItems.map(item => {
                    const Icon = item.icon
                    const isActive = pathname.startsWith(item.href)
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                                isActive ? "text-primary" : "text-muted-foreground"
                            )}
                        >
                            <Icon className={cn("w-6 h-6", isActive && "fill-current")} />
                            <span className="text-[10px] font-medium">{item.label}</span>
                        </Link>
                    )
                })}
            </nav>
        </>
    )
}
