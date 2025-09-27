import { AppShell, Burger, Group, NavLink, Title, Button, Text, Badge } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Link, Outlet, Form, useLocation, useNavigation } from "react-router";
import { IconUsers, IconStethoscope, IconList, IconCalendar, IconLogout, IconBuilding } from "@tabler/icons-react";

interface AppLayoutProps {
  currentUser: { userId: string; role: string; userName: string; organizationId: string } | null;
  children: React.ReactNode;
}

export function AppLayout({ currentUser, children }: AppLayoutProps) {
  const [opened, { toggle }] = useDisclosure();
  const navigation = useNavigation();
  const isLoggingOut = navigation.state === "submitting" && navigation.formAction === "/logout";

  // Role-based navigation
  const allNavLinks = [
    { href: "/patients", label: "Patients", icon: <IconUsers size={16} stroke={1.5} />, roles: ["admin", "superadmin", "practitioner"] },
    { href: "/practitioners", label: "Practitioners", icon: <IconStethoscope size={16} stroke={1.5} />, roles: ["admin", "superadmin"] },
    { href: "/encounters", label: "Encounters", icon: <IconList size={16} stroke={1.5} />, roles: ["admin", "superadmin", "practitioner"] },
    { href: "/appointments", label: "Appointments", icon: <IconCalendar size={16} stroke={1.5} />, roles: ["admin", "superadmin", "practitioner"] },
    { href: "/organization", label: "Organization", icon: <IconBuilding size={16} stroke={1.5} />, roles: ["admin", "superadmin", "practitioner"] },
  ];

  const navLinks = currentUser ? allNavLinks.filter(link => 
    link.roles.includes(currentUser.role)
  ) : [];

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 280, breakpoint: "sm", collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Title order={3}>FHIR HMS Playground</Title>
          </Group>
          <Group>
                {currentUser ? (
                  <Group gap="xs">
                    <Text size="sm" c="dimmed">Logged in as:</Text>
                    <Badge color={
                      currentUser.role === "superadmin" ? "red" : 
                      currentUser.role === "admin" ? "blue" : "green"
                    } variant="light">
                      {currentUser.userName}
                    </Badge>
                    <Text size="xs" c="dimmed">({currentUser.role})</Text>
                    <Text size="xs" c="dimmed">
                      Org: {currentUser.role === "superadmin" ? "All Organizations" : currentUser.organizationId}
                    </Text>
                    <Form method="post" action="/logout">
                      <Button 
                        variant="default" 
                        type="submit" 
                        leftSection={<IconLogout size={16} />}
                        loading={isLoggingOut}
                        disabled={isLoggingOut}
                      >
                        {isLoggingOut ? "Logging out..." : "Logout"}
                      </Button>
                    </Form>
                  </Group>
                ) : (
              <Button component="a" href="/login" variant="outline">
                Login
              </Button>
            )}
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="md">
        {navLinks.map((link) => (
          <NavLink key={link.label} component={Link} to={link.href} label={link.label} leftSection={link.icon} />
        ))}
      </AppShell.Navbar>
      <AppShell.Main>
        {children}
      </AppShell.Main>
    </AppShell>
  );
}


