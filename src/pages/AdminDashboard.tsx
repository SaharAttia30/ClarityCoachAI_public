import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableHead, TableRow, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AdminSidebar";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, UserCog, Users, BarChart2, AlertTriangle, CreditCard, ExternalLink, DollarSign, Eye, Search, Filter, Handshake, CheckCircle, XCircle, Megaphone, Facebook, Instagram, Twitter, Linkedin, Youtube, Mail, CalendarDays, Clock, BookOpen, Volume2 } from "lucide-react"; // Added Clock, BookOpen, Volume2
import { useAuthSession } from "@/hooks/useAuthSession";
import { useQuery } from "@tanstack/react-query";
import UserDetailsModal from "@/components/UserDetailsModal";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SessionTypeDistributionChart from "@/components/SessionTypeDistributionChart";
import UserGrowthChart from "@/components/UserGrowthChart";
import AverageSessionDurationChart from "@/components/AverageSessionDurationChart"; // New import
import ApiUsageBreakdownTable from "@/components/ApiUsageBreakdownTable"; // New import
import { fetchAllAffiliateProfiles, updateAffiliateStatus, fetchAllRoles, fetchUserCurrentRoles, updateUserRoles, fetchAllReferrals, updateReferralPaidStatus } from "@/utils/admin"; // Import new admin utilities
import type { Tables } from "@/integrations/supabase/types"; // Import Tables type
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"; // For AI Tone Distribution

type SubscriptionRow = {
  user_id: string; // This is auth.users.id
  clarity_user_id: string; // This is clarity_users.id
  email: string;
  display_name: string | null;
  full_name: string | null;
  phone_number: string | null;
  current_plan: string | null;
  hours_remaining: number | null;
  has_dedicated_line: boolean | null;
  stripe_customer_id: string | null;
  roles: string[]; // Add roles to SubscriptionRow
};

interface AiToneData {
  name: string;
  value: number;
}

const AI_TONE_COLORS = ["#A08D7A", "#D2AAA9", "#E7B7B4"]; // brand-coral, brand-clay, brand-rose

export default function AdminDashboard() {
  const { user, isLoading } = useAuthSession();
  const [userCount, setUserCount] = useState<number>(0);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [totalApiCost, setTotalApiCost] = useState<number>(0);
  const [totalHoursUsed, setTotalHoursUsed] = useState<number>(0); // New state
  const [totalJournalEntriesAnalyzed, setTotalJournalEntriesAnalyzed] = useState<number>(0); // New state
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null); // This will be auth.users.id

  // Filter states for users table
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPlan, setFilterPlan] = useState<string>("all");
  const [filterDedicatedLine, setFilterDedicatedLine] = useState<string>("all");
  const [filterRole, setFilterRole] = useState<string>("all"); // New filter for roles

  // Filter states for affiliates table
  const [affiliateSearchTerm, setAffiliateSearchTerm] = useState("");
  const [affiliateFilterStatus, setAffiliateFilterStatus] = useState<string>("all");

  // Filter states for referrals table
  const [referralSearchTerm, setReferralSearchTerm] = useState("");
  const [referralFilterPaidStatus, setReferralFilterPaidStatus] = useState<string>("all");

  // All available roles for the dropdowns
  const { data: allRoles, isLoading: loadingRoles, error: rolesError } = useQuery({
    queryKey: ["allRoles"],
    queryFn: fetchAllRoles,
  });

  // Check if the user has an 'admin' role
  const isAdmin = user?.roles?.includes("admin");

  // Fetch all clarity_users with their subscription details and roles
  const { data: subscriptionsData, isLoading: loadingSubscriptions, error: subscriptionsError, refetch: refetchSubscriptions } = useQuery({
    queryKey: ["adminSubscriptions", searchTerm, filterPlan, filterDedicatedLine, filterRole],
    queryFn: async () => {
      if (!user?.id || !isAdmin) return []; // Use user.id (auth.users.id) for initial check
      let query = supabase
        .from("clarity_users")
        .select("id, user_id, email, display_name, full_name, phone_number, current_plan, hours_remaining, has_dedicated_line, stripe_customer_id, users_roles(roles(name))")
        .order("created_at", { ascending: false });

      // Apply search term
      if (searchTerm) {
        query = query.or(`email.ilike.%${searchTerm}%,display_name.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%`);
      }

      // Apply plan filter
      if (filterPlan !== "all") {
        query = query.eq("current_plan", filterPlan === "null" ? null : filterPlan);
      }

      // Apply dedicated line filter
      if (filterDedicatedLine !== "all") {
        query = query.eq("has_dedicated_line", filterDedicatedLine === "yes");
      }

      const { data, error } = await query;
      if (error) throw error;

      const processedData: SubscriptionRow[] = data.map(row => ({
        user_id: row.user_id, // This is auth.users.id
        clarity_user_id: row.id, // This is clarity_users.id
        email: row.email,
        display_name: row.display_name,
        full_name: row.full_name,
        phone_number: row.phone_number,
        current_plan: row.current_plan,
        hours_remaining: row.hours_remaining,
        has_dedicated_line: row.has_dedicated_line,
        stripe_customer_id: row.stripe_customer_id,
        roles: row.users_roles.map((ur: any) => ur.roles?.name).filter(Boolean) as string[],
      }));

      // In-memory filter for roles (since direct filtering across relationships can be complex in Supabase RLS)
      if (filterRole !== "all") {
        return processedData.filter(row => row.roles.includes(filterRole));
      }

      return processedData;
    },
    enabled: !!user?.id && isAdmin,
  });

  // Fetch all affiliate profiles
  const { data: affiliateProfiles, isLoading: loadingAffiliates, error: affiliatesError, refetch: refetchAffiliates } = useQuery({
    queryKey: ["adminAffiliates", affiliateSearchTerm, affiliateFilterStatus],
    queryFn: async () => {
      let query = supabase
        .from("clarity_affiliates")
        .select("*")
        .order("created_at", { ascending: false });

      if (affiliateSearchTerm) {
        query = query.or(`name.ilike.%${affiliateSearchTerm}%,email.ilike.%${affiliateSearchTerm}%,referral_code.ilike.%${affiliateSearchTerm}%`);
      }

      if (affiliateFilterStatus !== "all") {
        query = query.eq("status", affiliateFilterStatus);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id && isAdmin,
  });

  // Fetch all referrals for payout management
  const { data: allReferrals, isLoading: loadingReferrals, error: referralsError, refetch: refetchReferrals } = useQuery({
    queryKey: ["adminAllReferrals", referralSearchTerm, referralFilterPaidStatus],
    queryFn: async () => {
      let query = supabase
        .from("clarity_referrals")
        .select("*, referred_user:clarity_users(email, display_name, full_name)")
        .order("created_at", { ascending: false });

      if (referralSearchTerm) {
        query = query.or(`referred_user.email.ilike.%${referralSearchTerm}%,referred_user.display_name.ilike.%${referralSearchTerm}%,referred_user.full_name.ilike.%${referralSearchTerm}%`);
      }

      if (referralFilterPaidStatus !== "all") {
        if (referralFilterPaidStatus === "paid") {
          query = query.not("paid_at", "is", null);
        } else { // unpaid
          query = query.is("paid_at", null);
        }
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id && isAdmin,
  });

  // Fetch AI Tone Distribution
  const { data: aiToneDistribution, isLoading: loadingAiToneDistribution, error: aiToneError } = useQuery<AiToneData[], Error>({
    queryKey: ["aiToneDistribution"],
    queryFn: async () => {
      const { data: sessions, error } = await supabase
        .from("coaching_sessions")
        .select("ai_tone_used");

      if (error) throw error;

      const counts: { [key: string]: number } = {};
      sessions.forEach(session => {
        const tone = session.ai_tone_used || "unknown";
        counts[tone] = (counts[tone] || 0) + 1;
      });

      return Object.keys(counts).map(tone => ({
        name: tone.charAt(0).toUpperCase() + tone.slice(1) + " Tone",
        value: counts[tone],
      }));
    },
    enabled: !!user?.id && isAdmin,
  });


  useEffect(() => {
    async function fetchStats() {
      setLoadingStats(true);
      // Fetch users count (using the same query as subscriptions for consistency)
      const { count: totalUsers, error: userCountErr } = await supabase
        .from("clarity_users")
        .select("count", { count: "exact" });
      setUserCount(totalUsers || 0);

      // Fetch sessions count
      const { count: totalSessions, error: sessionCountErr } = await supabase
        .from("coaching_sessions")
        .select("count", { count: "exact" });
      setSessionCount(totalSessions || 0);

      // Fetch total API cost
      const { data: apiCostData, error: apiCostError } = await supabase
        .from("api_usage_logs")
        .select("estimated_cost");

      if (apiCostError) {
        console.error("Error fetching API costs:", apiCostError);
        setTotalApiCost(0);
      } else {
        const sumCost = apiCostData?.reduce((sum, log) => sum + (log.estimated_cost || 0), 0) || 0;
        setTotalApiCost(sumCost);
      }

      // Fetch total hours used
      const { data: totalHoursData, error: totalHoursError } = await supabase
        .from("coaching_sessions")
        .select("duration_minutes");
      if (totalHoursError) {
        console.error("Error fetching total hours used:", totalHoursError);
        setTotalHoursUsed(0);
      } else {
        const sumMinutes = totalHoursData?.reduce((sum, session) => sum + (session.duration_minutes || 0), 0) || 0;
        setTotalHoursUsed(sumMinutes / 60); // Convert minutes to hours
      }

      // Fetch total journal entries analyzed
      const { count: totalAnalyzedEntries, error: analyzedEntriesError } = await supabase
        .from("journal_ai_analysis")
        .select("count", { count: "exact" });
      setTotalJournalEntriesAnalyzed(totalAnalyzedEntries || 0);


      // Fetch recent sessions
      const { data: sessions, error: sessionErr } = await supabase
        .from("coaching_sessions")
        .select("id, user_id, session_type, started_at")
        .order("started_at", { ascending: false })
        .limit(8);
      setRecentSessions(sessions ?? []);
      setLoadingStats(false);
    }
    if (isAdmin) {
      fetchStats();
    }
  }, [isAdmin]);

  const handleUpdateAffiliateStatus = async (affiliateId: string, status: Tables<'clarity_affiliates'>['status']) => {
    const action = status === 'approved' ? 'Approve' : 'Reject';
    if (!window.confirm(`Are you sure you want to ${action} this affiliate?`)) {
      return;
    }
    toast.loading(`${action}ing affiliate...`, { id: "affiliate-status-toast" });
    const { error } = await updateAffiliateStatus(affiliateId, status);
    if (error) {
      toast.error(`Failed to ${action} affiliate: ${error.message}`, { id: "affiliate-status-toast" });
    } else {
      toast.success(`Affiliate ${action}d successfully!`, { id: "affiliate-status-toast" });
      refetchAffiliates(); // Refresh the list
    }
  };

  const handleUpdateUserRole = async (authUserId: string, currentRoles: string[], newRole: string) => { // Changed parameter name
    if (!allRoles) {
      toast.error("Roles not loaded. Cannot update.");
      return;
    }

    const newRoleNames = newRole === "admin" ? ["user", "admin"] : ["user"]; // Simple logic: if 'admin' selected, add both, else just 'user'

    if (JSON.stringify(currentRoles.sort()) === JSON.stringify(newRoleNames.sort())) {
      toast.info("User already has this role configuration.");
      return;
    }

    toast.loading(`Updating role for user ${authUserId.slice(0, 6)}...`, { id: "role-update-toast" });
    const { error } = await updateUserRoles(authUserId, newRoleNames); // Pass authUserId

    if (error) {
      toast.error(`Failed to update role: ${error.message}`, { id: "role-update-toast" });
    } else {
      toast.success("User role updated successfully!", { id: "role-update-toast" });
      refetchSubscriptions(); // Refresh the user list to show updated roles
    }
  };

  const handleMarkReferralPaid = async (referralId: string, isPaid: boolean) => {
    const action = isPaid ? "unmark" : "mark";
    if (!window.confirm(`Are you sure you want to ${action} this referral as paid?`)) {
      return;
    }
    toast.loading(`${action}ing referral as paid...`, { id: "referral-paid-toast" });
    const paidAt = isPaid ? null : new Date().toISOString(); // If currently paid, unmark (set to null), else mark (set to now)
    const { error } = await updateReferralPaidStatus(referralId, paidAt);

    if (error) {
      toast.error(`Failed to ${action} referral: ${error.message}`, { id: "referral-paid-toast" });
    } else {
      toast.success(`Referral ${action}ed as paid successfully!`, { id: "referral-paid-toast" });
      refetchReferrals(); // Refresh the referrals list
    }
  };


  if (isLoading || loadingStats || loadingSubscriptions || loadingAffiliates || loadingRoles || loadingReferrals || loadingAiToneDistribution) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="animate-spin mr-2 text-brand-brown" /> <span className="text-muted-foreground">Loading admin dashboard...</span>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] bg-background">
        <AlertTriangle className="text-red-500 mb-3" size={36} />
        <p className="text-destructive font-semibold text-lg mb-2">You are not authorized to access the admin dashboard.</p>
        <p className="text-muted-foreground">You must be an admin to use this area.</p>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex w-full min-h-screen bg-background">
        <AppSidebar />
        <main className="flex-1 p-6 max-w-6xl mx-auto">
          <header className="flex justify-between items-center mb-6">
            <div>
              <h1 className="font-bold text-3xl mb-1 flex items-center gap-2">
                <UserCog className="text-brand-brown" /> Admin Dashboard
              </h1>
              <span className="text-muted-foreground text-base">
                Manage users, sessions, and view app analytics.
              </span>
            </div>
            <SidebarTrigger className="ml-3" />
          </header>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-6 mb-8"> {/* Adjusted grid columns */}
            <Card className="bg-brand-clay border border-border shadow-md">
              <CardHeader>
                <CardTitle className="text-brand-brown">
                  <Users className="inline mr-2 text-brand-brown" /> Users
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-brand-brown">{userCount}</div>
                <div className="text-muted-foreground text-sm">Registered users</div>
              </CardContent>
            </Card>
            <Card className="bg-brand-clay border border-border shadow-md">
              <CardHeader>
                <CardTitle className="text-brand-brown">
                  <BarChart2 className="inline mr-2 text-brand-brown" /> Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-brand-brown">{sessionCount}</div>
                <div className="text-muted-foreground text-sm">Sessions logged</div>
              </CardContent>
            </Card>
            <Card className="bg-brand-clay border border-border shadow-md">
              <CardHeader>
                <CardTitle className="text-brand-brown">
                  <DollarSign className="inline mr-2 text-brand-brown" /> Total API Costs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-brand-brown">${totalApiCost.toFixed(4)}</div>
                <div className="text-muted-foreground text-sm">
                  Estimated costs from AI services.
                </div>
              </CardContent>
            </Card>
            <Card className="bg-brand-clay border border-border shadow-md"> {/* New Card */}
              <CardHeader>
                <CardTitle className="text-brand-brown">
                  <Clock className="inline mr-2 text-brand-brown" /> Hours Used
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-brand-brown">{totalHoursUsed.toFixed(2)}</div>
                <div className="text-muted-foreground text-sm">Total coaching hours</div>
              </CardContent>
            </Card>
            <Card className="bg-brand-clay border border-border shadow-md"> {/* New Card */}
              <CardHeader>
                <CardTitle className="text-brand-brown">
                  <BookOpen className="inline mr-2 text-brand-brown" /> Journal Analyzed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-brand-brown">{totalJournalEntriesAnalyzed}</div>
                <div className="text-muted-foreground text-sm">Entries with AI analysis</div>
              </CardContent>
            </Card>
          </div>

          {/* Marketing Resources Section */}
          <section className="mt-10">
            <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-brand-brown">
              <Megaphone className="text-brand-brown" size={20} /> Marketing Resources
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <Card className="bg-brand-clay border border-border shadow-md">
                <CardHeader>
                  <CardTitle className="text-brand-brown">Social Media</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  <a href="https://facebook.com/yourcompany" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <Facebook className="h-5 w-5" /> Facebook
                  </a>
                  <a href="https://instagram.com/yourcompany" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <Instagram className="h-5 w-5" /> Instagram
                  </a>
                  <a href="https://twitter.com/yourcompany" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <Twitter className="h-5 w-5" /> Twitter/X
                  </a>
                  <a href="https://linkedin.com/company/yourcompany" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <Linkedin className="h-5 w-5" /> LinkedIn
                  </a>
                  <a href="https://youtube.com/yourchannel" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <Youtube className="h-5 w-5" /> YouTube
                  </a>
                </CardContent>
              </Card>
              <Card className="bg-brand-clay border border-border shadow-md">
                <CardHeader>
                  <CardTitle className="text-brand-brown">Analytics & Ads</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  <a href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <BarChart2 className="h-5 w-5" /> Google Analytics
                  </a>
                  <a href="https://ads.google.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <ExternalLink className="h-5 w-5" /> Google Ads
                  </a>
                  <a href="https://business.facebook.com/adsmanager/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <ExternalLink className="h-5 w-5" /> Facebook Ads
                  </a>
                </CardContent>
              </Card>
              <Card className="bg-brand-clay border border-border shadow-md">
                <CardHeader>
                  <CardTitle className="text-brand-brown">Email Marketing</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  <a href="https://mailchimp.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <Mail className="h-5 w-5" /> Mailchimp
                  </a>
                  <a href="https://convertkit.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-brand-brown hover:text-brand-coral transition">
                    <Mail className="h-5 w-5" /> ConvertKit
                  </a>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Analytics Charts Section */}
          <section className="mt-10">
            <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-brand-brown">
              <BarChart2 className="text-brand-brown" size={20} /> Analytics Overview
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <UserGrowthChart />
              <SessionTypeDistributionChart />
              <AverageSessionDurationChart />
              {/* AI Tone Distribution Chart */}
              <div className="bg-brand-clay rounded-lg shadow-md border border-border p-4 h-72 flex flex-col">
                <h3 className="font-semibold text-lg mb-2 text-brand-brown text-center flex items-center justify-center gap-2">
                  <Volume2 className="h-5 w-5 text-brand-brown" /> AI Tone Distribution
                </h3>
                {loadingAiToneDistribution ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="animate-spin text-brand-brown h-6 w-6" />
                    <p className="text-muted-foreground ml-2">Loading AI tone data...</p>
                  </div>
                ) : aiToneDistribution && aiToneDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={aiToneDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {aiToneDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={AI_TONE_COLORS[index % AI_TONE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-muted-foreground text-center h-full flex items-center justify-center">
                    No AI tone data available.
                  </div>
                )}
              </div>
            </div>
            <ApiUsageBreakdownTable />
          </section>

          {/* User Subscriptions Table */}
          <section className="mt-10">
            <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-brand-brown">
              <CreditCard className="text-brand-brown" size={20} /> User Subscriptions & CRM
            </h2>
            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-brand-sand rounded-md border border-border shadow-sm">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by email, name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 bg-white text-brand-brown border-border focus:border-brand-coral"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={filterPlan} onValueChange={setFilterPlan}>
                  <SelectTrigger className="w-[180px] bg-white text-brand-brown border-border focus:border-brand-coral">
                    <SelectValue placeholder="Filter by Plan" />
                  </SelectTrigger>
                  <SelectContent className="bg-white text-brand-brown border-border">
                    <SelectItem value="all">All Plans</SelectItem>
                    <SelectItem value="starter_10">Starter Plan</SelectItem>
                    <SelectItem value="growth_20">Growth Plan</SelectItem>
                    <SelectItem value="null">No Plan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={filterDedicatedLine} onValueChange={setFilterDedicatedLine}>
                  <SelectTrigger className="w-[180px] bg-white text-brand-brown border-border focus:border-brand-coral">
                    <SelectValue placeholder="Dedicated Line" />
                  </SelectTrigger>
                  <SelectContent className="bg-white text-brand-brown border-border">
                    <SelectItem value="all">All Lines</SelectItem>
                    <SelectItem value="yes">Has Dedicated Line</SelectItem>
                    <SelectItem value="no">No Dedicated Line</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={filterRole} onValueChange={setFilterRole}>
                  <SelectTrigger className="w-[180px] bg-white text-brand-brown border-border focus:border-brand-coral">
                    <SelectValue placeholder="Filter by Role" />
                  </SelectTrigger>
                  <SelectContent className="bg-white text-brand-brown border-border">
                    <SelectItem value="all">All Roles</SelectItem>
                    {allRoles?.map(role => (
                      <SelectItem key={role.id} value={role.name}>{role.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {(searchTerm || filterPlan !== "all" || filterDedicatedLine !== "all" || filterRole !== "all") && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSearchTerm("");
                    setFilterPlan("all");
                    setFilterDedicatedLine("all");
                    setFilterRole("all");
                  }}
                  className="text-brand-brown hover:bg-brand-rose/20"
                >
                  Clear Filters
                </Button>
              )}
            </div>

            <div className="rounded border overflow-x-auto bg-brand-clay shadow-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-brand-brown">Email</TableHead>
                    <TableHead className="text-brand-brown">Display Name</TableHead>
                    <TableHead className="text-brand-brown">Full Name</TableHead>
                    <TableHead className="text-brand-brown">Plan</TableHead>
                    <TableHead className="text-brand-brown">Hours Left</TableHead>
                    <TableHead className="text-brand-brown">Dedicated Line</TableHead>
                    <TableHead className="text-brand-brown">Role</TableHead> {/* New Role Column */}
                    <TableHead className="text-right text-brand-brown">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscriptionsData?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8}>
                        <span className="text-muted-foreground">No subscriptions found.</span>
                      </TableCell>
                    </TableRow>
                  ) : (
                    subscriptionsData?.map((sub) => (
                      <TableRow key={sub.user_id}>
                        <TableCell className="text-brand-brown">{sub.email}</TableCell>
                        <TableCell className="text-brand-brown">{sub.display_name || "N/A"}</TableCell>
                        <TableCell className="text-brand-brown">{sub.full_name || "N/A"}</TableCell>
                        <TableCell className="capitalize text-brand-brown">{sub.current_plan?.replace('_', ' ') || "N/A"}</TableCell>
                        <TableCell className="text-brand-brown">{sub.hours_remaining ?? "N/A"}</TableCell>
                        <TableCell className="text-brand-brown">{sub.has_dedicated_line ? "Yes" : "No"}</TableCell>
                        <TableCell className="text-brand-brown">
                          <Select
                            value={sub.roles.includes("admin") ? "admin" : "user"}
                            onValueChange={(newRole) => handleUpdateUserRole(sub.user_id, sub.roles, newRole)} // Pass auth.users.id
                          >
                            <SelectTrigger className="w-[100px] h-8 bg-white text-brand-brown border-border focus:border-brand-coral">
                              <SelectValue placeholder="Select Role" />
                            </SelectTrigger>
                            <SelectContent className="bg-white text-brand-brown border-border">
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedUserId(sub.user_id)} // Pass auth.users.id
                            className="text-brand-brown hover:bg-brand-rose/20"
                          >
                            <Eye className="h-4 w-4 mr-1" /> View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Affiliate Applications Table */}
          <section className="mt-10">
            <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-brand-brown">
              <Handshake className="text-brand-brown" size={20} /> Affiliate Applications
            </h2>
            {/* Filter Controls for Affiliates */}
            <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-brand-sand rounded-md border border-border shadow-sm">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, code..."
                  value={affiliateSearchTerm}
                  onChange={(e) => setAffiliateSearchTerm(e.target.value)}
                  className="pl-9 bg-white text-brand-brown border-border focus:border-brand-coral"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={affiliateFilterStatus} onValueChange={setAffiliateFilterStatus}>
                  <SelectTrigger className="w-[180px] bg-white text-brand-brown border-border focus:border-brand-coral">
                    <SelectValue placeholder="Filter by Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-white text-brand-brown border-border">
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(affiliateSearchTerm || affiliateFilterStatus !== "all") && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setAffiliateSearchTerm("");
                    setAffiliateFilterStatus("all");
                  }}
                  className="text-brand-brown hover:bg-brand-rose/20"
                >
                  Clear Filters
                </Button>
              )}
            </div>

            <div className="rounded border overflow-x-auto bg-brand-clay shadow-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-brand-brown">Name</TableHead>
                    <TableHead className="text-brand-brown">Email</TableHead>
                    <TableHead className="text-brand-brown">Status</TableHead>
                    <TableHead className="text-brand-brown">Referral Code</TableHead>
                    <TableHead className="text-brand-brown">Total Earnings</TableHead>
                    <TableHead className="text-right text-brand-brown">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {affiliateProfiles?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <span className="text-muted-foreground">No affiliate applications found.</span>
                      </TableCell>
                    </TableRow>
                  ) : (
                    affiliateProfiles?.map((affiliate) => (
                      <TableRow key={affiliate.id}>
                        <TableCell className="text-brand-brown">{affiliate.name}</TableCell>
                        <TableCell className="text-brand-brown">{affiliate.email}</TableCell>
                        <TableCell className="capitalize text-brand-brown">
                          {affiliate.status === 'approved' && <CheckCircle className="inline h-4 w-4 mr-1 text-green-600" />}
                          {affiliate.status === 'rejected' && <XCircle className="inline h-4 w-4 mr-1 text-red-500" />}
                          {affiliate.status}
                        </TableCell>
                        <TableCell className="text-brand-brown">{affiliate.referral_code || "N/A"}</TableCell>
                        <TableCell className="text-brand-brown">${(affiliate.total_earnings || 0).toFixed(2)}</TableCell>
                        <TableCell className="text-right">
                          {affiliate.status === 'pending' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleUpdateAffiliateStatus(affiliate.id, 'approved')}
                                className="text-green-600 hover:bg-green-50/20 mr-2"
                              >
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleUpdateAffiliateStatus(affiliate.id, 'rejected')}
                                className="text-red-500 hover:bg-red-50/20"
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {affiliate.status !== 'pending' && (
                            <span className="text-muted-foreground text-sm">No actions</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Affiliate Payout Management Table */}
          <section className="mt-10">
            <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-brand-brown">
              <DollarSign className="text-brand-brown" size={20} /> Affiliate Payouts
            </h2>
            {/* Filter Controls for Referrals */}
            <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-brand-sand rounded-md border border-border shadow-sm">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by referred user email/name..."
                  value={referralSearchTerm}
                  onChange={(e) => setReferralSearchTerm(e.target.value)}
                  className="pl-9 bg-white text-brand-brown border-border focus:border-brand-coral"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={referralFilterPaidStatus} onValueChange={setReferralFilterPaidStatus}>
                  <SelectTrigger className="w-[180px] bg-white text-brand-brown border-border focus:border-brand-coral">
                    <SelectValue placeholder="Filter by Paid Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-white text-brand-brown border-border">
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(referralSearchTerm || referralFilterPaidStatus !== "all") && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setReferralSearchTerm("");
                    setReferralFilterPaidStatus("all");
                  }}
                  className="text-brand-brown hover:bg-brand-rose/20"
                >
                  Clear Filters
                </Button>
              )}
            </div>

            <div className="rounded border overflow-x-auto bg-brand-clay shadow-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-brand-brown">Referral ID</TableHead>
                    <TableHead className="text-brand-brown">Referred User</TableHead>
                    <TableHead className="text-brand-brown">Commission</TableHead>
                    <TableHead className="text-brand-brown">Date</TableHead>
                    <TableHead className="text-brand-brown">Paid Status</TableHead>
                    <TableHead className="text-right text-brand-brown">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allReferrals?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <span className="text-muted-foreground">No referrals found.</span>
                      </TableCell>
                    </TableRow>
                  ) : (
                    allReferrals?.map((referral) => (
                      <TableRow key={referral.id}>
                        <TableCell className="truncate max-w-[8rem] text-brand-brown">{referral.id.slice(0, 8)}...</TableCell>
                        <TableCell className="text-brand-brown">{referral.referred_user?.email || "N/A"}</TableCell>
                        <TableCell className="text-brand-brown">${(referral.commission_amount || 0).toFixed(2)}</TableCell>
                        <TableCell className="text-brand-brown">{new Date(referral.created_at).toLocaleDateString()}</TableCell>
                        <TableCell className="text-brand-brown">
                          {referral.paid_at ? (
                            <span className="flex items-center text-green-600">
                              <CheckCircle className="inline h-4 w-4 mr-1" /> Paid
                            </span>
                          ) : (
                            <span className="flex items-center text-orange-500">
                              <CalendarDays className="inline h-4 w-4 mr-1" /> Unpaid
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleMarkReferralPaid(referral.id, !!referral.paid_at)}
                            className={`text-brand-brown hover:bg-brand-rose/20 ${referral.paid_at ? "text-orange-500" : "text-green-600"}`}
                          >
                            {referral.paid_at ? "Mark Unpaid" : "Mark Paid"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Recent Activity / Sessions */}
          <section className="mt-10">
            <h2 className="text-xl font-semibold mb-3 text-brand-brown">Recent Sessions</h2>
            <div className="rounded border overflow-x-auto bg-brand-clay shadow-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-brand-brown">Session ID</TableHead>
                    <TableHead className="text-brand-brown">User ID</TableHead>
                    <TableHead className="text-brand-brown">Type</TableHead>
                    <TableHead className="text-brand-brown">Started</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentSessions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4}>
                        <span className="text-muted-foreground">No sessions found.</span>
                      </TableCell>
                    </TableRow>
                  ) : (
                    recentSessions.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="truncate max-w-[8rem] text-brand-brown">{s.id.slice(0, 10)}...</TableCell>
                        <TableCell className="truncate max-w-[8rem] text-brand-brown">{s.user_id?.slice(0, 10)}...</TableCell>
                        <TableCell className="text-brand-brown">{s.session_type}</TableCell>
                        <TableCell className="text-brand-brown">
                          {s.started_at ? new Date(s.started_at).toLocaleString() : ""}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* User Details Modal */}
          <UserDetailsModal
            userId={selectedUserId} // This is auth.users.id
            open={!!selectedUserId}
            onClose={() => setSelectedUserId(null)}
          />
        </main>
      </div>
    </SidebarProvider>
  );
}