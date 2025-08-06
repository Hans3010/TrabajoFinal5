const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

// Este es el módulo de despliegue para nuestros tres contratos.
const TokenFarmModule = buildModule("TokenFarmModule", (m) => {
  // Obtenemos la cuenta que va a desplegar los contratos.
  const deployer = m.getAccount(0);

  // 1. Desplegamos el contrato LPToken.
  // Le pasamos la dirección del 'deployer' a su constructor.
  const lpToken = m.contract("LPToken", [deployer]);

  // 2. Desplegamos el contrato DAppToken.
  // También le pasamos la dirección del 'deployer' a su constructor.
  const dappToken = m.contract("DAppToken", [deployer]);

  // 3. Desplegamos el contrato TokenFarm.
  // Le pasamos las direcciones de los tokens ya desplegados a su constructor.
  const tokenFarm = m.contract("TokenFarm", [dappToken, lpToken]);

  // 4. [PASO CRÍTICO] Llamamos a la función `transferOwnership` en DappToken.
  // Esto le da al contrato TokenFarm el permiso para acuñar (mint) nuevos tokens de recompensa.
  m.call(dappToken, "transferOwnership", [tokenFarm]);

  // El módulo devuelve los contratos desplegados.
  return { lpToken, dappToken, tokenFarm };
});

module.exports = TokenFarmModule;
