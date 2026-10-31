from django.core.management.base import BaseCommand
from apps.authentication.models import User
from apps.organizations.models import Organization, OrganizationMember

class Command(BaseCommand):
    help = 'Seed initial development and test data for Munashi Toolbox'

    def handle(self, *args, **options):
        self.stdout.write("Seeding Munashi Toolbox database...")

        # Create Admin user
        admin_user, created = User.objects.get_or_create(
            email='admin@munashi.org',
            defaults={
                'id': 'usr-admin-system',
                'full_name': 'Hệ thống Quản trị Munashi',
                'role': 'admin',
                'phone': '+84 912 345 678',
                'language': 'vi',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        if created:
            admin_user.set_password('Admin@123456')
            admin_user.save()
            self.stdout.write(self.style.SUCCESS("Created admin user: admin@munashi.org / Admin@123456"))
        else:
            admin_user.set_password('Admin@123456')
            admin_user.save()
            self.stdout.write("Admin user already exists, updated password to Admin@123456")

        # Create Researcher user
        researcher, r_created = User.objects.get_or_create(
            email='investigator@munashi.org',
            defaults={
                'id': 'usr-investigator-01',
                'full_name': 'Nguyễn Văn Điều Tra',
                'role': 'researcher',
                'phone': '+84 987 654 321',
                'language': 'vi',
            }
        )
        if r_created:
            researcher.set_password('Investigator@123456')
            researcher.save()
            self.stdout.write(self.style.SUCCESS("Created researcher user: investigator@munashi.org / Investigator@123456"))

        # Create Organization 1
        org1, o1_created = Organization.objects.get_or_create(
            id='org-munashi-institute',
            defaults={
                'name': 'Munashi Research Institute',
                'description': 'Viện nghiên cứu dữ liệu thực địa và điều tra xã hội học',
                'owner': admin_user,
                'plan': 'pro',
                'billing_cycle': 'monthly',
                'quota_alert_threshold': 80,
            }
        )
        if o1_created:
            OrganizationMember.objects.get_or_create(organization=org1, user=admin_user, defaults={'role': 'owner'})
            OrganizationMember.objects.get_or_create(organization=org1, user=researcher, defaults={'role': 'member'})
            self.stdout.write(self.style.SUCCESS(f"Created organization: {org1.name}"))

        # Create Organization 2
        org2, o2_created = Organization.objects.get_or_create(
            id='org-forestry-surveys',
            defaults={
                'name': 'Viện Nghiên cứu Khảo sát Lâm nghiệp',
                'description': 'Tổ chức chuyên trách điều tra sinh thái và tài nguyên rừng',
                'owner': admin_user,
                'plan': 'enterprise',
                'billing_cycle': 'yearly',
                'quota_alert_threshold': 85,
            }
        )
        if o2_created:
            OrganizationMember.objects.get_or_create(organization=org2, user=admin_user, defaults={'role': 'owner'})
            self.stdout.write(self.style.SUCCESS("Created organization: Forestry Survey Institute"))

        self.stdout.write(self.style.SUCCESS("Database seeding completed successfully!"))
