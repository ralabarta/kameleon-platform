/**
 * Invitation Email Template
 *
 * React Email template for tenant invitation emails.
 */

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface InvitationEmailProps {
  inviterName: string;
  inviterEmail: string;
  tenantName: string;
  tenantSlug: string;
  invitationUrl: string;
  recipientName: string;
}

export default function InvitationEmail({
  inviterName = 'John Doe',
  inviterEmail = 'john@example.com',
  tenantName = 'Acme Corp',
  tenantSlug = 'acme',
  invitationUrl = 'https://acme.kameleon.dev/accept-invitation',
  recipientName = 'Jane Smith',
}: InvitationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        {inviterName} invited you to join {tenantName} on Kameleon Platform
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={box}>
            <Heading style={heading}>You've been invited!</Heading>

            <Text style={paragraph}>
              Hi {recipientName},
            </Text>

            <Text style={paragraph}>
              <strong>{inviterName}</strong> ({inviterEmail}) has invited you to join{' '}
              <strong>{tenantName}</strong> on Kameleon Platform.
            </Text>

            <Text style={paragraph}>
              Click the button below to accept the invitation and set up your account:
            </Text>

            <Button style={button} href={invitationUrl}>
              Accept Invitation
            </Button>

            <Text style={paragraph}>
              Or copy and paste this URL into your browser:
            </Text>

            <Link href={invitationUrl} style={link}>
              {invitationUrl}
            </Link>

            <Text style={paragraph}>
              This invitation link will expire in 7 days.
            </Text>

            <Text style={footer}>
              If you weren't expecting this invitation, you can safely ignore this email.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
};

const box = {
  padding: '0 48px',
};

const heading = {
  fontSize: '32px',
  lineHeight: '1.3',
  fontWeight: '700',
  color: '#484848',
  marginBottom: '24px',
};

const paragraph = {
  fontSize: '16px',
  lineHeight: '1.4',
  color: '#484848',
  marginBottom: '16px',
};

const button = {
  backgroundColor: '#2563eb',
  borderRadius: '6px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  padding: '12px 20px',
  marginTop: '24px',
  marginBottom: '24px',
};

const link = {
  color: '#2563eb',
  fontSize: '14px',
  textDecoration: 'underline',
  wordBreak: 'break-all' as const,
};

const footer = {
  fontSize: '14px',
  lineHeight: '1.4',
  color: '#898989',
  marginTop: '32px',
  paddingTop: '24px',
  borderTop: '1px solid #e6e6e6',
};
