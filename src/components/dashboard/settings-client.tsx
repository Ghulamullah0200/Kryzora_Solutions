'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  changePasswordAction,
  submitFeedbackAction,
  updateSettingsAction,
} from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { useToast } from '@/components/ui/toast';

export function SettingsClient({
  businessId,
  initial,
}: {
  businessId: string;
  initial: {
    businessName: string;
    city: string;
    instagramHandle: string;
    whatsappInfo: string;
    websiteUrl: string;
    preferredContactTime: string;
    emailNotifications: boolean;
  };
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [profile, setProfile] = useState(initial);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const [rating, setRating] = useState('5');
  const [category, setCategory] = useState('Focal Person Support');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateSettingsAction(businessId, profile);
      if (!res.ok) {
        toast({ title: 'Could not save settings', description: res.error, tone: 'danger' });
        return;
      }
      toast({ title: 'Business settings saved', tone: 'success' });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await changePasswordAction({ currentPassword, newPassword });
      if (!res.ok) {
        toast({ title: 'Password change failed', description: res.error, tone: 'danger' });
        return;
      }
      toast({ title: 'Password updated', tone: 'success' });
      setCurrentPassword('');
      setNewPassword('');
    } finally {
      setSavingPass(false);
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingFeedback(true);
    try {
      const res = await submitFeedbackAction(businessId, {
        rating: Number(rating),
        category,
        message: feedbackMsg,
      });
      if (!res.ok) {
        toast({ title: 'Could not send feedback', description: res.error, tone: 'danger' });
        return;
      }
      toast({ title: 'Feedback sent to Kryzora team', tone: 'success' });
      setFeedbackMsg('');
    } finally {
      setSendingFeedback(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Manage your business profile, language, password, notifications, and feedback.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Business Profile & Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Field label="Business Name" htmlFor="bizName">
                <Input
                  id="bizName"
                  required
                  value={profile.businessName}
                  onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                />
              </Field>
              <Field label="City" htmlFor="bizCity">
                <Input
                  id="bizCity"
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                />
              </Field>
              <Field label="Instagram Handle" htmlFor="bizIg">
                <Input
                  id="bizIg"
                  value={profile.instagramHandle}
                  onChange={(e) => setProfile({ ...profile, instagramHandle: e.target.value })}
                />
              </Field>
              <Field label="WhatsApp Broadcast Info" htmlFor="bizWa">
                <Input
                  id="bizWa"
                  value={profile.whatsappInfo}
                  onChange={(e) => setProfile({ ...profile, whatsappInfo: e.target.value })}
                />
              </Field>
              <Field label="Website URL" htmlFor="bizWeb">
                <Input
                  id="bizWeb"
                  value={profile.websiteUrl}
                  onChange={(e) => setProfile({ ...profile, websiteUrl: e.target.value })}
                />
              </Field>
              <Field label="Preferred Contact Window" htmlFor="bizTime">
                <Input
                  id="bizTime"
                  value={profile.preferredContactTime}
                  onChange={(e) => setProfile({ ...profile, preferredContactTime: e.target.value })}
                />
              </Field>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={profile.emailNotifications}
                  onChange={(e) =>
                    setProfile({ ...profile, emailNotifications: e.target.checked })
                  }
                  className="h-4 w-4 accent-bronze"
                />
                <span>Receive transactional email reminders</span>
              </label>

              <div className="flex items-center justify-between border-t border-mist pt-3">
                <div className="flex items-center gap-2 text-sm text-muted">
                  <span>Language:</span>
                  <LanguageSwitcher />
                </div>
                <Button type="submit" variant="primary" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Field label="Current Password" htmlFor="currPass">
                  <Input
                    id="currPass"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </Field>
                <Field label="New Password" htmlFor="newPass">
                  <Input
                    id="newPass"
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </Field>
                <Button type="submit" variant="secondary" disabled={savingPass}>
                  {savingPass ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Send Feedback</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleFeedback} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Rating (1 to 5)" htmlFor="fbRating">
                    <Select
                      id="fbRating"
                      value={rating}
                      onChange={(e) => setRating(e.target.value)}
                    >
                      <option value="5">5 - Excellent</option>
                      <option value="4">4 - Good</option>
                      <option value="3">3 - Okay</option>
                      <option value="2">2 - Needs Work</option>
                      <option value="1">1 - Poor</option>
                    </Select>
                  </Field>
                  <Field label="Area" htmlFor="fbCat">
                    <Select
                      id="fbCat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="Focal Person Support">Focal Person Support</option>
                      <option value="Service Quality">Service Quality</option>
                      <option value="Platform & App">Platform & App</option>
                    </Select>
                  </Field>
                </div>
                <Field label="Your Message" htmlFor="fbMsg">
                  <Textarea
                    id="fbMsg"
                    required
                    placeholder="Share what is working well or what we should improve..."
                    value={feedbackMsg}
                    onChange={(e) => setFeedbackMsg(e.target.value)}
                  />
                </Field>
                <Button type="submit" variant="primary" disabled={sendingFeedback}>
                  {sendingFeedback ? 'Sending...' : 'Send Feedback'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
