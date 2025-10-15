"""
ASGI config for router_monitoring project.
"""

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'router_monitoring.settings')

application = get_asgi_application()
