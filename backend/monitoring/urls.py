from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'routers', views.RouterViewSet)
router.register(r'interfaces', views.InterfaceViewSet)
router.register(r'traffic-data', views.TrafficDataViewSet)
router.register(r'monitoring-sessions', views.MonitoringSessionViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
