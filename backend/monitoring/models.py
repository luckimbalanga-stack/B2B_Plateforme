from django.db import models
from django.contrib.auth.models import User
import json


class Router(models.Model):
    """Modèle pour représenter un routeur à monitorer"""
    
    SNMP_VERSION_CHOICES = [
        ('v1', 'SNMP v1'),
        ('v2c', 'SNMP v2c'),
        ('v3', 'SNMP v3'),
    ]
    
    name = models.CharField(max_length=200, verbose_name="Nom du routeur")
    ip_address = models.GenericIPAddressField(verbose_name="Adresse IP")
    snmp_version = models.CharField(
        max_length=3, 
        choices=SNMP_VERSION_CHOICES, 
        default='v2c',
        verbose_name="Version SNMP"
    )
    
    # Configuration SNMP v1/v2c
    community = models.CharField(
        max_length=100, 
        blank=True, 
        null=True,
        verbose_name="Community String"
    )
    
    # Configuration SNMP v3
    username = models.CharField(
        max_length=100, 
        blank=True, 
        null=True,
        verbose_name="Nom d'utilisateur SNMP v3"
    )
    auth_protocol = models.CharField(
        max_length=20, 
        blank=True, 
        null=True,
        choices=[
            ('MD5', 'MD5'),
            ('SHA', 'SHA'),
            ('SHA224', 'SHA224'),
            ('SHA256', 'SHA256'),
            ('SHA384', 'SHA384'),
            ('SHA512', 'SHA512'),
        ],
        verbose_name="Protocole d'authentification"
    )
    auth_password = models.CharField(
        max_length=100, 
        blank=True, 
        null=True,
        verbose_name="Mot de passe d'authentification"
    )
    priv_protocol = models.CharField(
        max_length=20, 
        blank=True, 
        null=True,
        choices=[
            ('DES', 'DES'),
            ('3DES', '3DES'),
            ('AES', 'AES'),
            ('AES192', 'AES192'),
            ('AES256', 'AES256'),
        ],
        verbose_name="Protocole de chiffrement"
    )
    priv_password = models.CharField(
        max_length=100, 
        blank=True, 
        null=True,
        verbose_name="Mot de passe de chiffrement"
    )
    
    # Configuration générale
    port = models.IntegerField(default=161, verbose_name="Port SNMP")
    timeout = models.IntegerField(default=5, verbose_name="Timeout (secondes)")
    retries = models.IntegerField(default=3, verbose_name="Nombre de tentatives")
    
    # Métadonnées
    description = models.TextField(blank=True, null=True, verbose_name="Description")
    is_active = models.BooleanField(default=True, verbose_name="Actif")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    
    class Meta:
        verbose_name = "Routeur"
        verbose_name_plural = "Routeurs"
        ordering = ['name']
    
    def __str__(self):
        return f"{self.name} ({self.ip_address})"
    
    def get_snmp_config(self):
        """Retourne la configuration SNMP sous forme de dictionnaire"""
        config = {
            'version': self.snmp_version,
            'host': self.ip_address,
            'port': self.port,
            'timeout': self.timeout,
            'retries': self.retries,
        }
        
        if self.snmp_version in ['v1', 'v2c']:
            config['community'] = self.community
        elif self.snmp_version == 'v3':
            config.update({
                'username': self.username,
                'auth_protocol': self.auth_protocol,
                'auth_password': self.auth_password,
                'priv_protocol': self.priv_protocol,
                'priv_password': self.priv_password,
            })
        
        return config


class Interface(models.Model):
    """Modèle pour représenter une interface réseau du routeur"""
    
    INTERFACE_TYPES = [
        ('ethernet', 'Ethernet'),
        ('fastethernet', 'FastEthernet'),
        ('gigabitethernet', 'GigabitEthernet'),
        ('serial', 'Serial'),
        ('loopback', 'Loopback'),
        ('vlan', 'VLAN'),
        ('tunnel', 'Tunnel'),
        ('other', 'Autre'),
    ]
    
    router = models.ForeignKey(Router, on_delete=models.CASCADE, related_name='interfaces')
    name = models.CharField(max_length=100, verbose_name="Nom de l'interface")
    description = models.CharField(max_length=200, blank=True, null=True, verbose_name="Description")
    interface_type = models.CharField(
        max_length=20, 
        choices=INTERFACE_TYPES, 
        default='ethernet',
        verbose_name="Type d'interface"
    )
    index = models.IntegerField(verbose_name="Index SNMP")
    status = models.CharField(
        max_length=20,
        choices=[
            ('up', 'Actif'),
            ('down', 'Inactif'),
            ('testing', 'Test'),
            ('unknown', 'Inconnu'),
        ],
        default='unknown',
        verbose_name="Statut"
    )
    admin_status = models.CharField(
        max_length=20,
        choices=[
            ('up', 'Activé'),
            ('down', 'Désactivé'),
            ('testing', 'Test'),
        ],
        default='up',
        verbose_name="Statut administrateur"
    )
    speed = models.BigIntegerField(null=True, blank=True, verbose_name="Vitesse (bps)")
    mtu = models.IntegerField(null=True, blank=True, verbose_name="MTU")
    mac_address = models.CharField(max_length=17, blank=True, null=True, verbose_name="Adresse MAC")
    ip_address = models.GenericIPAddressField(null=True, blank=True, verbose_name="Adresse IP")
    subnet_mask = models.GenericIPAddressField(null=True, blank=True, verbose_name="Masque de sous-réseau")
    
    # Métadonnées
    is_monitored = models.BooleanField(default=True, verbose_name="Monitoré")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "Interface"
        verbose_name_plural = "Interfaces"
        ordering = ['router', 'name']
        unique_together = ['router', 'index']
    
    def __str__(self):
        return f"{self.router.name} - {self.name}"


class TrafficData(models.Model):
    """Modèle pour stocker les données de trafic des interfaces"""
    
    interface = models.ForeignKey(Interface, on_delete=models.CASCADE, related_name='traffic_data')
    timestamp = models.DateTimeField(auto_now_add=True, verbose_name="Horodatage")
    
    # Données de trafic en octets
    bytes_in = models.BigIntegerField(verbose_name="Octets reçus")
    bytes_out = models.BigIntegerField(verbose_name="Octets envoyés")
    
    # Données de trafic en bits (calculées)
    bits_in = models.BigIntegerField(verbose_name="Bits reçus")
    bits_out = models.BigIntegerField(verbose_name="Bits envoyés")
    
    # Données de paquets
    packets_in = models.BigIntegerField(null=True, blank=True, verbose_name="Paquets reçus")
    packets_out = models.BigIntegerField(null=True, blank=True, verbose_name="Paquets envoyés")
    
    # Données d'erreurs
    errors_in = models.BigIntegerField(null=True, blank=True, verbose_name="Erreurs reçues")
    errors_out = models.BigIntegerField(null=True, blank=True, verbose_name="Erreurs envoyées")
    
    # Données de suppression
    discards_in = models.BigIntegerField(null=True, blank=True, verbose_name="Suppressions reçues")
    discards_out = models.BigIntegerField(null=True, blank=True, verbose_name="Suppressions envoyées")
    
    class Meta:
        verbose_name = "Donnée de trafic"
        verbose_name_plural = "Données de trafic"
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['interface', '-timestamp']),
            models.Index(fields=['-timestamp']),
        ]
    
    def __str__(self):
        return f"{self.interface} - {self.timestamp.strftime('%Y-%m-%d %H:%M:%S')}"
    
    def save(self, *args, **kwargs):
        # Calculer les bits à partir des octets
        self.bits_in = self.bytes_in * 8
        self.bits_out = self.bytes_out * 8
        super().save(*args, **kwargs)


class MonitoringSession(models.Model):
    """Modèle pour gérer les sessions de monitoring"""
    
    router = models.ForeignKey(Router, on_delete=models.CASCADE, related_name='monitoring_sessions')
    started_at = models.DateTimeField(auto_now_add=True, verbose_name="Début de session")
    ended_at = models.DateTimeField(null=True, blank=True, verbose_name="Fin de session")
    is_active = models.BooleanField(default=True, verbose_name="Session active")
    
    # Statistiques de la session
    total_samples = models.IntegerField(default=0, verbose_name="Nombre total d'échantillons")
    successful_samples = models.IntegerField(default=0, verbose_name="Échantillons réussis")
    failed_samples = models.IntegerField(default=0, verbose_name="Échantillons échoués")
    
    # Configuration de la session
    collection_interval = models.IntegerField(default=60, verbose_name="Intervalle de collecte (secondes)")
    
    class Meta:
        verbose_name = "Session de monitoring"
        verbose_name_plural = "Sessions de monitoring"
        ordering = ['-started_at']
    
    def __str__(self):
        return f"Session {self.router.name} - {self.started_at.strftime('%Y-%m-%d %H:%M:%S')}"
    
    @property
    def success_rate(self):
        """Calcule le taux de succès de la session"""
        if self.total_samples == 0:
            return 0
        return (self.successful_samples / self.total_samples) * 100
