import type { Metadata } from "next";
import { formatDistanceToNowStrict } from "date-fns";
import { PageContainer, PageHeader } from "@/components/app/page";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, Badge } from "@/components/ui/misc";
import { Table, TBody, THead, Td, Th, Tr } from "@/components/ui/table";
import { InviteDialog, MemberMenu } from "@/components/app/invite-dialog";
import { getSession, listTeam } from "@/lib/data";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Team" };

const roles = [
  { role: "Owner", desc: "Full access, including billing and deleting the workspace." },
  { role: "Admin", desc: "Manage team, billing and all orders." },
  { role: "Member", desc: "Place and manage orders, chat with writers." },
  { role: "Viewer", desc: "Read-only access to orders and content." },
];

async function TeamPage() {
  const [team, { org }] = await Promise.all([listTeam(), getSession()]);
  return (
    <PageContainer>
      <PageHeader title="Team" crumbs={[{ label: "Team" }]} description={`${team.length} people in ${org.name}`} actions={<InviteDialog />} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-hidden">
          <Table>
            <THead>
              <tr>
                <Th>Member</Th>
                <Th>Role</Th>
                <Th className="hidden md:table-cell">Last active</Th>
                <Th className="w-12">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </THead>
            <TBody>
              {team.map((m) => (
                <Tr key={m.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <Avatar name={m.status === "invited" ? m.email : m.name} color={m.avatarColor} size={32} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 font-medium">
                          {m.status === "invited" ? m.email : m.name}
                          {m.status === "invited" && <Badge tone="warning">Invited</Badge>}
                        </span>
                        {m.status !== "invited" && <span className="block text-xs text-muted-foreground">{m.email}</span>}
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <span className="capitalize">{m.role}</span>
                  </Td>
                  <Td className="hidden text-muted-foreground md:table-cell">
                    {m.lastActive ? formatDistanceToNowStrict(new Date(m.lastActive), { addSuffix: true }) : "—"}
                  </Td>
                  <Td>
                    <MemberMenu id={m.id} name={m.status === "invited" ? m.email : m.name} role={m.role} invited={m.status === "invited"} />
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Roles" description="What each role can do." />
          <ul className="flex flex-col gap-3 p-5">
            {roles.map((r) => (
              <li key={r.role} className="rounded-lg border border-border p-3.5">
                <p className="text-[13px] font-semibold">{r.role}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{r.desc}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </PageContainer>
  );
}

export default streamed(TeamPage);
