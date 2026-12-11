'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { TeamSpecialty } from '@prisma/client';
import { createStaffUserAction, setUserAccountStatusAction } from '@/actions/staff-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Field, Input, Select } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export interface StaffMemberDTO {
  id: string;
  name: string;
  email: string | null;
  role: string;
  specialty: string | null;
  status: string;
}

export function AdminStaffClient({ staff }: { staff: StaffMemberDTO[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'FOCAL_PERSON' | 'TEAM_MEMBER'>('FOCAL_PERSON');
  const [specialty, setSpecialty] = useState<TeamSpecialty>('DESIGNER');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createStaffUserAction({
        name,
        email,
        password,
        role,
        specialty: role === 'TEAM_MEMBER' ? specialty : undefined,
      });
      if (!res.ok) {
        toast({ title: 'Could not create staff account', description: res.error, tone: 'danger' });
        return;
      }
      toast({ title: 'Staff account created', tone: 'success' });
      setName('');
      setEmail('');
      setPassword('');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Team & Staff</h1>
        <p className="mt-1 text-sm text-muted">
          Create Focal Person and Specialist Team Member accounts, set specialties, or deactivate.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Add Staff Member</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <Field label="Full Name" htmlFor="stName">
                <Input
                  id="stName"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Work Email" htmlFor="stEmail">
                <Input
                  id="stEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Initial Password" htmlFor="stPass">
                <Input
                  id="stPass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Field label="Role" htmlFor="stRole">
                <Select
                  id="stRole"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'FOCAL_PERSON' | 'TEAM_MEMBER')}
                >
                  <option value="FOCAL_PERSON">Focal Person</option>
                  <option value="TEAM_MEMBER">Team Member (Specialist)</option>
                </Select>
              </Field>
              {role === 'TEAM_MEMBER' ? (
                <Field label="Specialty" htmlFor="stSpec">
                  <Select
                    id="stSpec"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value as TeamSpecialty)}
                  >
                    <option value="DESIGNER">Designer</option>
                    <option value="VIDEOGRAPHER">Videographer</option>
                    <option value="ADS_SPECIALIST">Ads Specialist</option>
                    <option value="DEVELOPER">Developer</option>
                    <option value="CONTENT_MANAGER">Content Manager</option>
                    <option value="LOGISTICS">Logistics</option>
                  </Select>
                </Field>
              ) : null}
              <Button type="submit" variant="primary" className="w-full" disabled={saving}>
                {saving ? 'Creating...' : 'Create Staff Account'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Active & Deactivated Staff ({staff.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-mist p-0">
            {staff.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-navy">{s.name}</p>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-xs text-muted">
                    {s.email} &middot; {s.role.replace('_', ' ')}
                    {s.specialty ? ` · ${s.specialty.replace('_', ' ')}` : ''}
                  </p>
                </div>
                {s.role !== 'ADMIN' ? (
                  s.status === 'ACTIVE' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await setUserAccountStatusAction(
                          s.id,
                          'BLOCKED',
                          'Deactivated by Administrator',
                        );
                        router.refresh();
                      }}
                    >
                      Deactivate
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={async () => {
                        await setUserAccountStatusAction(s.id, 'ACTIVE');
                        router.refresh();
                      }}
                    >
                      Reactivate
                    </Button>
                  )
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
