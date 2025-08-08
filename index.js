require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, PermissionFlagsBits, Partials, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ActivityType } = require('discord.js');

const configPath = path.join(__dirname, 'config.json');
let config = { welcomeChannel: null };

if (fs.existsSync(configPath)) {
    config = JSON.parse(fs.readFileSync(configPath));
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ],
    partials: [Partials.Channel]
});

client.once('ready', () => {
    console.log(`✅ Bot avviato come ${client.user.tag}`);

    client.application.commands.set([
        {
            name: 'setupverify',
            description: 'Imposta il pannello di verifica (solo admin)'
        },
        {
            name: 'setstatus',
            description: 'Imposta lo status e il messaggio del bot (solo admin)',
            options: [
                {
                    name: 'tipo',
                    type: 3,
                    description: 'Tipo di stato (online, idle, dnd)',
                    required: true,
                    choices: [
                        { name: 'Online', value: 'online' },
                        { name: 'Inattivo', value: 'idle' },
                        { name: 'Non disturbare', value: 'dnd' }
                    ]
                },
                {
                    name: 'attivita',
                    type: 3,
                    description: 'Testo dello stato',
                    required: true
                }
            ]
        },
        {
            name: 'setwelcome',
            description: 'Imposta il canale di benvenuto (solo admin)',
            options: [
                {
                    name: 'canale',
                    type: 7,
                    description: 'Il canale di benvenuto',
                    required: true
                }
            ]
        },
        {
            name: 'testwelcome',
            description: 'Invia un messaggio di benvenuto di test (solo admin)'
        }
    ]);
});

client.on('interactionCreate', async (interaction) => {
    if (interaction.isChatInputCommand()) {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: '❌ Solo gli amministratori possono usare questo comando.', ephemeral: true });
        }

        if (interaction.commandName === 'setupverify') {
            const embed = new EmbedBuilder()
                .setTitle('✅ Verifica')
                .setDescription('Clicca il pulsante qui sotto per verificarti ed entrare nel server!')
                .setColor('#00FF7F');

            const button = new ButtonBuilder()
                .setCustomId('verify_button')
                .setLabel('Verificati')
                .setStyle(ButtonStyle.Success);

            const row = new ActionRowBuilder().addComponents(button);

            // Conferma privata all'admin
            await interaction.reply({ content: '✅ Pannello di verifica inviato con successo.', ephemeral: true });
            // Messaggio pubblico per tutti
            await interaction.channel.send({ embeds: [embed], components: [row] });
        }

        if (interaction.commandName === 'setstatus') {
            const tipo = interaction.options.getString('tipo');
            const attivita = interaction.options.getString('attivita');

            client.user.setPresence({
                status: tipo,
                activities: [{ name: attivita, type: ActivityType.Watching }]
            });

            await interaction.reply({ content: `✅ Stato aggiornato a **${tipo}** con attività "**${attivita}**"`, ephemeral: true });
        }

        if (interaction.commandName === 'setwelcome') {
            const canale = interaction.options.getChannel('canale');
            config.welcomeChannel = canale.id;
            fs.writeFileSync(configPath, JSON.stringify(config));
            await interaction.reply({ content: `✅ Canale di benvenuto impostato su ${canale}`, ephemeral: true });
        }

        if (interaction.commandName === 'testwelcome') {
            if (!config.welcomeChannel) {
                return interaction.reply({ content: '❌ Nessun canale di benvenuto impostato.', ephemeral: true });
            }
            const canale = interaction.guild.channels.cache.get(config.welcomeChannel);
            if (!canale) {
                return interaction.reply({ content: '❌ Canale non trovato.', ephemeral: true });
            }
            canale.send(`Benvenuto nel server Cfg di Geonix e Argentina ${interaction.user}`);
            await interaction.reply({ content: '✅ Messaggio di test inviato.', ephemeral: true });
        }
    }

    if (interaction.isButton()) {
        if (interaction.customId === 'verify_button') {
            const role = interaction.guild.roles.cache.get(process.env.VERIFY_ROLE_ID);
            if (!role) {
                return interaction.reply({ content: '❌ Ruolo di verifica non trovato. Contatta un admin.', ephemeral: true });
            }

            const member = interaction.guild.members.cache.get(interaction.user.id);

            if (member.roles.cache.has(role.id)) {
                return interaction.reply({ content: '⚠️ Sei già verificato!', ephemeral: true });
            }

            await member.roles.add(role);
            await interaction.reply({ content: '✅ Sei stato verificato con successo!', ephemeral: true });
        }
    }
});

client.on('guildMemberAdd', (member) => {
    if (!config.welcomeChannel) return;
    const canale = member.guild.channels.cache.get(config.welcomeChannel);
    if (!canale) return;
    canale.send(`Benvenuto nel server Cfg di Geonix e Argentina ${member}`);
});

client.login(process.env.DISCORD_TOKEN);
