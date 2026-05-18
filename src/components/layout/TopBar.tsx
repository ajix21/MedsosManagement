import { auth, signOut } from '@/auth'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ThemeToggle } from './ThemeToggle'
import { AccountSwitcher } from './AccountSwitcher'
import { LogOut } from 'lucide-react'

export async function TopBar() {
  const session = await auth()
  return (
    <header className="h-12 bg-slate-900 border-b border-slate-800 flex items-center px-4 gap-3">
      <AccountSwitcher />
      <div className="flex-1" />
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-indigo-700 text-white text-xs">
                {session?.user?.name?.[0]?.toUpperCase() ?? 'U'}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700 text-slate-100">
          <DropdownMenuItem disabled className="text-slate-400 text-xs">
            {session?.user?.email}
          </DropdownMenuItem>
          <form action={async () => {
            'use server'
            await signOut({ redirectTo: '/login' })
          }}>
            <DropdownMenuItem asChild>
              <button type="submit" className="w-full flex items-center gap-2 cursor-pointer">
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </DropdownMenuItem>
          </form>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
