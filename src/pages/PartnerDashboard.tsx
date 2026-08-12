import React from "react";
import Navbar from "@/components/Navbar";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useQuery } from "@tanstack/react-query";
import { fetchAffiliateProfile, fetchAffiliateReferrals } from "@/utils/partners";
import { Loader2, User, DollarSign, Link, CheckCircle, XCircle, Clock, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function PartnerDashboard() {
  const { user, isLoading: userLoading } = useAuthSession();

  // Handle initial user session loading
  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading user session...</p>
      </div>
    );
  }

  // Handle unauthenticated user
  if (!user || !user.clarity_user_id) { // Also check for clarity_user_id
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-6">Please log in to access the partner dashboard.</p>
        <Button onClick={() => window.location.href = "/auth?mode=login"} className="bg-brand-clay text-brand-brown hover:bg-brand-rose/80">
          Go to Login
        </Button>
      </div>
    );
  }

  // Handle case where logged-in user has no email (should be rare for email/password auth)
  if (!user.email) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Email Not Found</h1>
        <p className="text-muted-foreground mb-6">
          Your user profile does not have an associated email address. This is required for the partner dashboard.
          Please contact support.
        </p>
      </div>
    );
  }

  // Fetch affiliate profile (now enabled unconditionally as user and email are guaranteed)
  const { data: affiliateProfile, isLoading: profileLoading, error: profileError, refetch: refetchAffiliateProfile } = useQuery({
    queryKey: ["affiliateProfile", user.email],
    queryFn: async () => {
      const { data, error } = await fetchAffiliateProfile(user.email!);
      if (error) throw error;
      return data;
    },
    enabled: true, // Always enabled if user and email are present
  });

  // Fetch affiliate referrals (enabled only if affiliateProfile is loaded and has an ID)
  const { data: referrals, isLoading: referralsLoading, error: referralsError, refetch: refetchReferrals } = useQuery({
    queryKey: ["affiliateReferrals", affiliateProfile?.id],
    queryFn: async () => {
      if (!affiliateProfile?.id) return [];
      const { data, error } = await fetchAffiliateReferrals(affiliateProfile.id);
      if (error) throw error;
      return data;
    },
    enabled: !!affiliateProfile?.id,
  });

  // Show loading state for profile and referrals
  if (profileLoading || referralsLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading partner dashboard...</p>
      </div>
    );
  }

  // Handle errors during profile fetching
  if (profileError) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Error Loading Profile</h1>
        <p className="text-destructive mb-6">There was an error fetching your partner profile: {profileError.message}</p>
        <p className="text-muted-foreground">Please try again later or contact support.</p>
      </div>
    );
  }

  // Handle case where no affiliate profile exists for the user
  if (!affiliateProfile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Not a Registered Partner</h1>
        <p className="text-muted-foreground mb-6">
          It looks like you don't have an active partner profile.
        </p>
        <p className="text-muted-foreground mb-6">
          If you've applied, your application might still be pending review.
        </p>
        <Button onClick={() => window.location.href = "/partners"} className="bg-brand-clay text-brand-brown hover:bg-brand-rose/80">
          Apply to Partner Program
        </Button>
      </div>
    );
  }

  // Handle cases where affiliate profile exists but is not approved
  const isApproved = affiliateProfile.status === "approved";

  if (!isApproved) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Partner Application Status: {affiliateProfile.status?.toUpperCase()}</h1>
        <p className="text-muted-foreground mb-6">
          Your partner application is currently under review or has been {affiliateProfile.status}.
        </p>
        {affiliateProfile.status === "pending" && (
          <p className="text-muted-foreground">We typically review applications within 72 hours. Thank you for your patience!</p>
        )}
        {affiliateProfile.status === "rejected" && (
          <p className="text-muted-foreground">If you believe this is an error, please contact support.</p>
        )}
      </div>
    );
  }

  const handleCopyReferralLink = () => {
    if (affiliateProfile.referral_code) {
      const referralLink = `${window.location.origin}/auth?referral=${affiliateProfile.referral_code}`;
      navigator.clipboard.writeText(referralLink);
      toast.success("Referral link copied to clipboard!");
    } else {
      toast.error("No referral code available.");
    }
  };

  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <div className="max-w-4xl mx-auto py-12 px-4 flex-1">
        <h1 className="text-3xl font-bold mb-8 text-center text-brand-brown flex items-center justify-center gap-3">
          <User className="h-8 w-8 text-brand-coral" /> Your Partner Dashboard
        </h1>

        {/* Partner Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <Card className="bg-brand-clay border border-border shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Status</CardTitle>
              {isApproved ? <CheckCircle className="h-4 w-4 text-green-600" /> : <Clock className="h-4 w-4 text-orange-500" />}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize text-brand-brown">{affiliateProfile.status}</div>
              <p className="text-xs text-muted-foreground">Your application status</p>
            </CardContent>
          </Card>
          <Card className="bg-brand-clay border border-border shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Total Earnings</CardTitle>
              <DollarSign className="h-4 w-4 text-brand-brown" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-brand-brown">${(affiliateProfile.total_earnings || 0).toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Lifetime earnings from referrals</p>
            </CardContent>
          </Card>
          <Card className="bg-brand-clay border border-border shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Referral Code</CardTitle>
              <Link className="h-4 w-4 text-brand-brown" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-brand-brown">{affiliateProfile.referral_code || "N/A"}</div>
              <p className="text-xs text-muted-foreground">Your unique code</p>
            </CardContent>
          </Card>
        </div>

        {/* Referral Link Section */}
        <div className="bg-brand-clay rounded-lg shadow-md border border-border p-6 mb-8">
          <h2 className="text-xl font-bold mb-4 text-brand-brown flex items-center gap-2">
            <Link className="h-5 w-5 text-brand-coral" /> Share Your Referral Link
          </h2>
          <p className="text-muted-foreground mb-4">
            Share this link with your audience to track sign-ups and earn commissions.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              type="text"
              readOnly
              value={`${window.location.origin}/auth?referral=${affiliateProfile.referral_code || ''}`}
              className="flex-1 bg-white text-brand-brown border-border focus:border-brand-coral"
            />
            <Button
              onClick={handleCopyReferralLink}
              disabled={!affiliateProfile.referral_code}
              className="bg-brand-coral text-white hover:bg-brand-coral/90 transition"
            >
              Copy Link
            </Button>
          </div>
        </div>

        {/* Recent Referrals Table */}
        <div className="bg-brand-clay rounded-lg shadow-md border border-border p-6">
          <h2 className="text-xl font-bold mb-4 text-brand-brown flex items-center gap-2">
            <Users className="h-5 w-5 text-brand-coral" /> Your Referrals
          </h2>
          {referralsLoading ? (
            <div className="text-center py-8">
              <Loader2 className="animate-spin text-brand-brown h-6 w-6 mx-auto" />
              <p className="text-muted-foreground mt-2">Loading referrals...</p>
            </div>
          ) : referralsError ? (
            <div className="text-red-600 text-center py-8">Error loading referrals: {referralsError.message}</div>
          ) : referrals && referrals.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-brand-brown">Referred User</TableHead>
                    <TableHead className="text-brand-brown">Date</TableHead>
                    <TableHead className="text-brand-brown">Commission</TableHead>
                    <TableHead className="text-brand-brown">Paid Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referrals.map((referral) => (
                    <TableRow key={referral.id}>
                      <TableCell className="text-brand-brown">
                        {referral.referred_user?.display_name || referral.referred_user?.full_name || referral.referred_user?.email || "N/A"}
                      </TableCell>
                      <TableCell className="text-brand-brown">{new Date(referral.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-brand-brown">${(referral.commission_amount || 0).toFixed(2)}</TableCell>
                      <TableCell className="text-brand-brown">
                        {referral.paid_at ? (
                          <span className="flex items-center text-green-600">
                            <CheckCircle className="h-4 w-4 mr-1" /> Paid
                          </span>
                        ) : (
                          <span className="flex items-center text-orange-500">
                            <Clock className="h-4 w-4 mr-1" /> Pending
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-center text-muted-foreground italic py-8">No referrals yet. Share your link to start earning!</p>
          )}
        </div>
      </div>
      <footer className="w-full py-7 text-center mt-auto bg-surface text-muted text-sm opacity-80">
        &copy; {new Date().getFullYear()} ClarityCoachAI. All rights reserved.
      </footer>
    </div>
  );
}